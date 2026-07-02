import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Platform, PermissionsAndroid, Alert } from "react-native";
import { BleManager, Device, State } from "react-native-ble-plx";

// Types
export type DeviceType = "helmet" | "watch" | "bike" | "obd";

export interface DeviceState {
  id: string;
  name: string;
  subtitle: string;
  status: "CONNECTED" | "NOT PAIRED" | "PROFILE ONLY";
  battery: number | null;
  icon: string;
  iconFamily: "Feather" | "MaterialCommunityIcons" | "Ionicons";
  color: string;
  type: DeviceType;
}

export interface ScannedDevice {
  id: string;
  name: string;
  rssi: number;
  rawDevice?: Device;
}

interface BleContextType {
  devices: Record<string, DeviceState>;
  discoveredDevices: ScannedDevice[];
  isScanning: boolean;
  scanForDevices: () => Promise<void>;
  pairDevice: (device: ScannedDevice) => Promise<void>;
  disconnectDevice: (deviceId: string) => Promise<void>;
  getDeviceByType: (type: DeviceType) => DeviceState | undefined;
}

const BleContext = createContext<BleContextType | undefined>(undefined);

// Singleton BleManager (must be initialized outside or held in ref/state to prevent recreation)
// We wrap this in a try/catch because if the user mistakenly runs this in standard Expo Go, 
// the native module will be null and 'new BleManager()' will hard crash the entire app on boot.
let bleManager: BleManager | null = null;
try {
  bleManager = new BleManager();
} catch (e) {
  console.warn("BLE Native Module missing. Ensure you are using a Custom Dev Client, not Expo Go.");
}

export function BleProvider({ children }: { children: React.ReactNode }) {
  const [devices, setDevices] = useState<Record<string, DeviceState>>({});
  const [discoveredDevices, setDiscoveredDevices] = useState<ScannedDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [bleState, setBleState] = useState<State>(State.Unknown);

  // Track active connections
  const connectedDevicesRef = useRef<{ [id: string]: Device }>({});

  useEffect(() => {
    if (!bleManager) return;
    const subscription = bleManager.onStateChange((state) => {
      setBleState(state);
    }, true);
    return () => subscription.remove();
  }, []);

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      const apiLevel = parseInt(Platform.Version.toString(), 10);
      if (apiLevel >= 31) {
        const result = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]);
        return (
          result['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED &&
          result['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED &&
          result['android.permission.ACCESS_FINE_LOCATION'] === PermissionsAndroid.RESULTS.GRANTED
        );
      } else {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        return result === PermissionsAndroid.RESULTS.GRANTED;
      }
    }
    return true; // iOS is handled automatically
  };

  const scanForDevices = async () => {
    if (!bleManager) {
      Alert.alert("Native Build Required", "Bluetooth scanning requires a Custom Dev Client. It cannot run in standard Expo Go.");
      return;
    }

    if (bleState !== State.PoweredOn) {
      Alert.alert("Bluetooth Offline", "Please ensure Bluetooth is powered on.");
      return;
    }

    const hasPermissions = await requestPermissions();
    if (!hasPermissions) {
      Alert.alert("Permission Denied", "RiderMate needs Bluetooth permissions to scan for gear.");
      return;
    }

    setIsScanning(true);
    setDiscoveredDevices([]);

    bleManager.startDeviceScan(null, { allowDuplicates: false }, (error, scannedDevice) => {
      if (error) {
        console.error("BLE Scan Error", error);
        setIsScanning(false);
        return;
      }

      if (scannedDevice && scannedDevice.name) {
        setDiscoveredDevices(prev => {
          // Avoid duplicates in state
          if (prev.findIndex(d => d.id === scannedDevice.id) > -1) return prev;
          
          return [...prev, {
            id: scannedDevice.id,
            name: scannedDevice.name || "Unknown Device",
            rssi: scannedDevice.rssi || -100,
            rawDevice: scannedDevice
          }];
        });
      }
    });

    // Auto-stop scanning after 10 seconds
    setTimeout(() => {
      if (bleManager) {
        bleManager.stopDeviceScan();
      }
      setIsScanning(false);
    }, 10000);
  };

  const pairDevice = async (scannedDevice: ScannedDevice) => {
    if (!scannedDevice.rawDevice || !bleManager) return;
    
    // Auto-stop scanning when pairing begins
    bleManager.stopDeviceScan();
    setIsScanning(false);

    try {
      // 1. Connect
      const device = await scannedDevice.rawDevice.connect();
      connectedDevicesRef.current[device.id] = device;

      // 2. Discover Services (Required for native BLE)
      await device.discoverAllServicesAndCharacteristics();

      // 3. Determine Type via Heuristics
      let type: DeviceType = "obd";
      let icon = "engine-outline";
      let iconFamily: "Feather" | "MaterialCommunityIcons" | "Ionicons" = "MaterialCommunityIcons";
      let color = "#fed7aa"; // orange

      const name = scannedDevice.name.toUpperCase();
      if (name.includes("SENA") || name.includes("CARDO") || name.includes("HELMET")) {
        type = "helmet";
        icon = "headphones";
        iconFamily = "Feather";
        color = "#fca5a5"; // red
      } else if (name.includes("GARMIN") || name.includes("WATCH") || name.includes("GALAXY") || name.includes("BOAT")) {
        type = "watch";
        icon = "watch";
        iconFamily = "Feather";
        color = "#a7f3d0"; // green
      } else if (name.includes("RE ") || name.includes("KTM") || name.includes("BMW") || name.includes("CLASSIC")) {
        type = "bike";
        icon = "motorbike";
        iconFamily = "MaterialCommunityIcons";
        color = "#fef08a"; // yellow
      }

      // Add to paired global state
      setDevices(prev => ({
        ...prev,
        [device.id]: {
          id: device.id,
          name: scannedDevice.name || "Unknown Device",
          subtitle: "Paired via BLE",
          status: "CONNECTED",
          battery: 100, // TODO: Read real battery characteristic 0x180F
          icon,
          iconFamily,
          color,
          type
        }
      }));

      // Listen for unexpected disconnects
      device.onDisconnected((error, disconnectedDevice) => {
        setDevices(prev => {
          if (!prev[disconnectedDevice.id]) return prev;
          return {
            ...prev,
            [disconnectedDevice.id]: {
              ...prev[disconnectedDevice.id],
              status: "NOT PAIRED",
              battery: null
            }
          };
        });
        delete connectedDevicesRef.current[disconnectedDevice.id];
      });

    } catch (error) {
      console.error("Pairing Error", error);
      Alert.alert("Pairing Failed", "Could not establish a connection to this device.");
    }
  };

  const disconnectDevice = async (deviceId: string) => {
    try {
      if (!bleManager) return;
      const device = connectedDevicesRef.current[deviceId];
      if (device) {
        await bleManager.cancelDeviceConnection(deviceId);
      }
      
      setDevices(prev => {
        const next = { ...prev };
        if (next[deviceId]) {
          next[deviceId].status = "NOT PAIRED";
          next[deviceId].battery = null;
        }
        return next;
      });
      delete connectedDevicesRef.current[deviceId];
    } catch (error) {
      console.error("Disconnect Error", error);
    }
  };

  const getDeviceByType = (type: DeviceType) => {
    return Object.values(devices).find(d => d.type === type);
  };

  return (
    <BleContext.Provider value={{
      devices,
      discoveredDevices,
      isScanning,
      scanForDevices,
      pairDevice,
      disconnectDevice,
      getDeviceByType
    }}>
      {children}
    </BleContext.Provider>
  );
}

export function useBleManager() {
  const context = useContext(BleContext);
  if (!context) {
    throw new Error("useBleManager must be used within a BleProvider");
  }
  return context;
}
