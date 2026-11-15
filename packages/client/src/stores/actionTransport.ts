import { ActionRequest, ActionResult } from "@phasewise/shared";

let serial = 0;
/** Request identity is not a credential; LAN HTTP may lack randomUUID. */
export function newActionId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${++serial}-${Math.random().toString(36).slice(2)}`
  );
}

export interface PendingAction {
  request: ActionRequest;
  acceptedVersion?: number;
  resynchronizing: boolean;
}

/** The acceptance and snapshot may arrive in either order. */
export function isActionSettled(
  pending: PendingAction,
  stateVersion: number,
): boolean {
  return (
    pending.acceptedVersion !== undefined &&
    stateVersion >= pending.acceptedVersion
  );
}

export function acceptedAction(
  pending: PendingAction,
  result: ActionResult,
): PendingAction {
  return { ...pending, acceptedVersion: result.version };
}
