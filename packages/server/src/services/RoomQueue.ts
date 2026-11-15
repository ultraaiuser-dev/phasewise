/** Serializes every room write; a failed operation cannot poison later work. */
export class RoomQueue {
  private tails = new Map<string, Promise<unknown>>();
  run<T>(roomId: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(roomId) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(operation);
    this.tails.set(roomId, next);
    void next
      .finally(() => {
        if (this.tails.get(roomId) === next) this.tails.delete(roomId);
      })
      .catch(() => undefined);
    return next;
  }
}
