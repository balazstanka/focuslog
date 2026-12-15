"use client";

import { useState, type ComponentProps } from "react";
import type { UseMutationResult } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type UserActionDialogProps<Variables> = {
  label: string;
  title: string;
  description: string;
  variant: ComponentProps<typeof Button>["variant"];
  mutation: UseMutationResult<unknown, Error, Variables>;
  variables: NoInfer<Variables>;
};

export function UserActionDialog<Variables>({
  label,
  title,
  description,
  variant,
  mutation,
  variables,
}: UserActionDialogProps<Variables>) {
  const [isOpen, setIsOpen] = useState(false);

  function changeOpen(open: boolean) {
    mutation.reset();
    setIsOpen(open);
  }

  function confirmAction() {
    mutation.mutate(variables, { onSuccess: () => setIsOpen(false) });
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} size="sm">
          {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {mutation.isError && <p className="text-sm text-destructive">{mutation.error.message}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>Cancel</AlertDialogCancel>
          <Button
            type="button"
            variant={variant}
            disabled={mutation.isPending}
            onClick={confirmAction}
          >
            {label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
