import { AddDeviceDialog } from "@/components/devices/add-device-dialog";
import { DeviceList } from "@/components/devices/device-list";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DevicesPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="mx-auto w-full max-w-5xl text-2xl font-semibold">Devices</h1>
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <CardTitle className="text-xl">Trackers</CardTitle>
          <CardDescription>
            Each computer runs its own tracker with its own API key. Trackers record only during a
            work block.
          </CardDescription>
          <CardAction>
            <AddDeviceDialog />
          </CardAction>
        </CardHeader>
        <CardContent>
          <DeviceList />
        </CardContent>
      </Card>
    </div>
  );
}
