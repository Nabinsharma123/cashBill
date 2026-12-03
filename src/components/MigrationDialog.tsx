import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Database, HardDriveDownload } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";

interface PendingMigration {
  tag: string;
  createdAt: number;
}

interface MigrationDialogProps {
  onReady: () => void;
}

export const MigrationDialog: React.FC<MigrationDialogProps> = ({
  onReady,
}) => {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingMigrations, setPendingMigrations] = useState<
    PendingMigration[]
  >([]);
  const [backupPreviewPath, setBackupPreviewPath] = useState("");
  const [isChecking, setIsChecking] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdBackupPath, setCreatedBackupPath] = useState<string | null>(
    null,
  );

  const checkMigrations = useCallback(async () => {
    if (!window.electronAPI?.getMigrationStatus) {
      onReady();
      setIsChecking(false);
      return;
    }

    setIsChecking(true);
    setStatusError(null);
    try {
      const status = await window.electronAPI.getMigrationStatus();
      if (status?.hasPending) {
        setPendingMigrations(status.pendingMigrations || []);
        setBackupPreviewPath(status.backupPreviewPath || "");
        setIsOpen(true);
      } else {
        setIsOpen(false);
        onReady();
      }
    } catch (err: any) {
      setStatusError(err?.message || String(err));
      setIsOpen(true);
    } finally {
      setIsChecking(false);
    }
  }, [onReady]);

  useEffect(() => {
    checkMigrations();
  }, [checkMigrations]);

  const handleRunMigrations = async () => {
    if (!window.electronAPI?.runMigrations) return;
    setIsRunning(true);
    setErrorMessage(null);
    try {
      const result = await window.electronAPI.runMigrations();
      if (result.backupPath) {
        setCreatedBackupPath(result.backupPath);
      }
      if (result.success) {
        await queryClient.invalidateQueries();
        setIsOpen(false);
        onReady();
      } else {
        setErrorMessage(result.error || "Migration failed.");
      }
    } catch (err: any) {
      setErrorMessage(err?.message || String(err));
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen}>
      <DialogContent
        className="sm:max-w-[540px]"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            {statusError
              ? "Database Migration Check Failed"
              : "Database Migration Required"}
          </DialogTitle>
          <DialogDescription>
            {statusError
              ? "Could not verify database migration status. Please retry before continuing."
              : "Unapplied database schema migrations were detected. Please run them before continuing to use the application."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {!statusError && pendingMigrations.length > 0 && (
            <div className="rounded-md border border-border bg-muted/40 p-3 space-y-1.5">
              <div className="text-xs font-semibold text-foreground">
                Pending Migration Files ({pendingMigrations.length})
              </div>
              <ul className="space-y-1 max-h-32 overflow-y-auto">
                {pendingMigrations.map((m) => (
                  <li
                    key={m.tag}
                    className="text-xs font-mono text-muted-foreground"
                  >
                    • {m.tag}.sql
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!statusError && (
            <div className="flex items-start gap-2.5 rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              <HardDriveDownload className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-medium text-foreground">
                  Automatic Backup Before Migration
                </div>
                <p>
                  A backup of your existing database will be created at{" "}
                  <span className="font-mono text-foreground break-all">
                    {backupPreviewPath || "/backup/database{timestamp}.db"}
                  </span>{" "}
                  before running migrations.
                </p>
              </div>
            </div>
          )}

          {(statusError || errorMessage) && (
            <div className="flex items-start gap-2.5 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <div className="font-semibold">
                  {statusError ? "Status Check Failed" : "Migration Failed"}
                </div>
                <p className="whitespace-pre-wrap break-words">
                  {statusError || errorMessage}
                </p>
                {createdBackupPath && (
                  <p className="text-foreground">
                    Your database backup was saved at:{" "}
                    <span className="font-mono font-semibold break-all">
                      {createdBackupPath}
                    </span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {statusError ? (
            <Button
              type="button"
              onClick={checkMigrations}
              disabled={isChecking}
            >
              {isChecking ? "Checking..." : "Retry Check"}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleRunMigrations}
              disabled={isRunning}
            >
              {isRunning
                ? "Backing up & Running Migrations..."
                : errorMessage
                  ? "Retry Migration"
                  : "Backup & Run Migrations"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
