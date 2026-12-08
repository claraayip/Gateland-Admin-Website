"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AsyncStatus = "loading" | "error" | "empty" | "success";

export interface UseAsyncDataOptions<T> {
  initialData?: T;
  enabled?: boolean;
  isEmpty?: (data: T) => boolean;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
}

export interface UseAsyncDataResult<T> {
  data: T | undefined;
  status: AsyncStatus;
  error: string | null;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  isSuccess: boolean;
  refetch: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | undefined>>;
}

function defaultIsEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

export function useAsyncData<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  options: UseAsyncDataOptions<T> = {}
): UseAsyncDataResult<T> {
  const {
    initialData,
    enabled = true,
    isEmpty = defaultIsEmpty,
    onSuccess,
    onError,
  } = options;

  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState<boolean>(
    enabled && initialData === undefined
  );
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const execute = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetcherRef.current(controller.signal);
      if (controller.signal.aborted) return;

      setData(result);
      setIsLoading(false);
      onSuccess?.(result);
    } catch (err) {
      if (controller.signal.aborted) return;

      const parsedError =
        err instanceof Error ? err : new Error("Terjadi kesalahan memuat data");
      setError(parsedError.message);
      setIsLoading(false);
      onError?.(parsedError);
    }
  }, [onSuccess, onError]);

  useEffect(() => {
    if (!enabled) return;
    if (initialData !== undefined) return;

    void execute();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [enabled, initialData, execute]);

  const emptyState = !isLoading && !error && (data === undefined || isEmpty(data));

  const status: AsyncStatus = isLoading
    ? "loading"
    : error
      ? "error"
      : emptyState
        ? "empty"
        : "success";

  return {
    data,
    status,
    error,
    isLoading,
    isError: status === "error",
    isEmpty: status === "empty",
    isSuccess: status === "success",
    refetch: execute,
    setData,
  };
}