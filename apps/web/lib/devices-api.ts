"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreateDeviceResponseSchema,
  DeviceListResponseSchema,
  DeviceSchema,
  type CreateDeviceRequest,
  type RenameDeviceRequest,
} from "@focuslog/shared";
import { fetchFromApi } from "./api";

const DEVICES_POLL_MS = 10_000;

export const deviceKeys = {
  all: ["devices"] as const,
};

function fetchDevices() {
  return fetchFromApi("/devices", DeviceListResponseSchema);
}

function createDevice(request: CreateDeviceRequest) {
  return fetchFromApi("/devices", CreateDeviceResponseSchema, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

function renameDevice({ deviceId, ...request }: RenameDeviceRequest & { deviceId: string }) {
  return fetchFromApi(`/devices/${deviceId}`, DeviceSchema, {
    method: "PATCH",
    body: JSON.stringify(request),
  });
}

function deleteDevice(deviceId: string) {
  return fetchFromApi(`/devices/${deviceId}`, DeviceSchema, { method: "DELETE" });
}

export function useDevices() {
  return useQuery({
    queryKey: deviceKeys.all,
    queryFn: fetchDevices,
    refetchInterval: DEVICES_POLL_MS,
  });
}

function useRefreshDevices() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: deviceKeys.all });
}

export function useCreateDevice() {
  return useMutation({ mutationFn: createDevice, onSuccess: useRefreshDevices() });
}

export function useRenameDevice() {
  return useMutation({ mutationFn: renameDevice, onSuccess: useRefreshDevices() });
}

export function useDeleteDevice() {
  return useMutation({ mutationFn: deleteDevice, onSuccess: useRefreshDevices() });
}
