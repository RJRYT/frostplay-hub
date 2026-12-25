import { Workbox } from 'workbox-window';

interface PWAUpdateEvent {
  type: 'update-available' | 'updated';
  payload?: unknown;
}

type PWAEventListener = (event: PWAUpdateEvent) => void;

interface DeferredInstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

class PWAManager {
  private wb: Workbox | null = null;
  private listeners: PWAEventListener[] = [];
  private registration: ServiceWorkerRegistration | null = null;

  async init() {
    if (import.meta.env.DEV) return;

    if ('serviceWorker' in navigator) {
      this.wb = new Workbox('/frostplay-hub/sw.js');
      
      this.wb.addEventListener('controlling', () => {
        window.location.reload();
      });

      this.wb.addEventListener('waiting', () => {
        this.notifyListeners({ type: 'update-available' });
      });

      this.wb.addEventListener('activated', () => {
        this.notifyListeners({ type: 'updated' });
      });

      try {
        this.registration = await this.wb.register();
        console.log('SW registered: ', this.registration);
      } catch (registrationError) {
        console.log('SW registration failed: ', registrationError);
      }
    }
  }

  addEventListener(listener: PWAEventListener) {
    this.listeners.push(listener);
  }

  removeEventListener(listener: PWAEventListener) {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  private notifyListeners(event: PWAUpdateEvent) {
    this.listeners.forEach(listener => listener(event));
  }

  async skipWaiting() {
    if (this.wb) {
      this.wb.messageSkipWaiting();
    }
  }

  async update() {
    if (this.registration) {
      await this.registration.update();
    }
  }
}

export const pwaManager = new PWAManager();

// Install prompt handling
let deferredPrompt: DeferredInstallPrompt | null = null;

window.addEventListener('beforeinstallprompt', (event) => {
  const installEvent = event as DeferredInstallPrompt;
  installEvent.preventDefault();
  deferredPrompt = installEvent;
});

export const showInstallPrompt = async (): Promise<boolean> => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    return outcome === 'accepted';
  }
  return false;
};

export const isInstallable = () => !!deferredPrompt;

export const isStandalone = () => 
  window.matchMedia('(display-mode: standalone)').matches ||
  (window.navigator as Navigator & { standalone?: boolean }).standalone === true;