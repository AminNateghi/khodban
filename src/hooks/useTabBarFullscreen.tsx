import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

type TripFullscreenState = {
  isFullscreen: boolean;
  setIsFullscreen: Dispatch<SetStateAction<boolean>>;
};

const TripFullscreenContext = createContext<TripFullscreenState | null>(null);

export function TripFullscreenProvider({ children }: { children: ReactNode }) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  return (
    <TripFullscreenContext.Provider value={{ isFullscreen, setIsFullscreen }}>
      {children}
    </TripFullscreenContext.Provider>
  );
}

export function useTripFullscreen() {
  const context = useContext(TripFullscreenContext);
  if (!context) {
    throw new Error("Trip full-screen context is missing");
  }

  return context;
}
