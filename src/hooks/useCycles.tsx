import { useState, useEffect } from "react";
import { getAllCycles, getActiveCycles } from "@/services/cycles.service";
import { AcademicCycle } from "@/models/interfaces/cycles";
import { CICLO_OPTIONS } from "@/data/enums";

interface UseCyclesOptions {
  activeOnly?: boolean;
}

export function useCycles(options: UseCyclesOptions = {}) {
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [cycleOptions, setCycleOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCycles = async () => {
      try {
        setLoading(true);
        const data = options.activeOnly 
          ? await getActiveCycles() 
          : await getAllCycles();
        setCycles(data);
        setCycleOptions(data.map(c => c.nombre));
      } catch (err) {
        setError((err as Error).message);
        setCycleOptions([]);
      } finally {
        setLoading(false);
      }
    };

    loadCycles();
  }, [options.activeOnly]);

  const defaultCycle = cycleOptions[0] || "";

  // romanOptions son los números romanos (I, II, III, IV) para el nivel/ciclo del curso
  const romanOptions = CICLO_OPTIONS;

  return { cycles, cycleOptions, romanOptions, loading, error, defaultCycle };
}
