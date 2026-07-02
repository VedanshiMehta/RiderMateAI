import React, { createContext, useContext, useEffect, useState } from "react";
import { Hazard, subscribeToHazards } from "../services/hazardService";

interface HazardContextType {
  hazards: Hazard[];
  loading: boolean;
}

const HazardContext = createContext<HazardContextType>({ hazards: [], loading: true });

export const useHazards = () => useContext(HazardContext);

export const HazardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToHazards((data) => {
      setHazards(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <HazardContext.Provider value={{ hazards, loading }}>
      {children}
    </HazardContext.Provider>
  );
};
