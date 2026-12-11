import { Button } from "@/components/ui/button";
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
            Each computer runs its own tracker with its own API key. Trackers record only during a work block.
          </CardDescription>
          <CardAction className="flex flex-col items-end gap-1">
            <Button type="button" disabled>
              Add device
            </Button>
            <span className="text-xs text-muted-foreground">To Do</span>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            No devices yet. Add a device to start tracking your activity.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
