import { create } from 'zustand';
import { mountAll } from '@/components/LazyMount';

interface TourState {
  running: boolean;
  paused: boolean;
  step: number;
  start: () => void;
  stop: () => void;
  setPaused: (p: boolean) => void;
  setStep: (n: number) => void;
}
export const useTour = create<TourState>((set) => ({
  running: false,
  paused: false,
  step: 0,
  start: () => {
    mountAll();
    set({ running: true, paused: false, step: 0 });
  },
  stop: () => set({ running: false, paused: false, step: 0 }),
  setPaused: (paused) => set({ paused }),
  setStep: (step) => set({ step }),
}));
