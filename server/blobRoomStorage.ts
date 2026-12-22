import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { RoomStorage, SharedRoom } from "./distributedRooms.js";

const PREFIX = "noel-monopoly/v1/";
const ROOM_LIFETIME = 24 * 60 * 60 * 1000;
const AUDIO_LIFETIME = 120000;
interface RoomDocument {
  expiresAt: number;
  room: SharedRoom;
}
interface AudioDocument {
  expiresAt: number;
  audio: string;
}

/** Private, strongly consistent reads paired with ETag-conditional writes. */
export class BlobRoomStorage implements RoomStorage {
  private async read(
    path: string,
  ): Promise<{ text: string; etag: string } | null> {
    const result = await get(path, {
      access: "private",
      useCache: false,
      abortSignal: AbortSignal.timeout(10000),
    });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return {
      text: await new Response(result.stream).text(),
      etag: result.blob.etag,
    };
  }
  private roomPath(code: string): string {
    return `${PREFIX}rooms/${code}.json`;
  }
  private audioPath(key: string): string {
    return `${PREFIX}audio/${key.replace(/[^a-zA-Z0-9-]/g, "_")}.json`;
  }
  async create(room: SharedRoom): Promise<boolean> {
    const path = this.roomPath(room.code);
    try {
      await put(
        path,
        JSON.stringify({
          expiresAt: Date.now() + ROOM_LIFETIME,
          room,
        } satisfies RoomDocument),
        {
          access: "private",
          addRandomSuffix: false,
          allowOverwrite: false,
          contentType: "application/json",
          cacheControlMaxAge: 60,
          ttlDays: 1,
          abortSignal: AbortSignal.timeout(10000),
        },
      );
      return true;
    } catch (error) {
      if (await this.read(path)) return false;
      throw error;
    }
  }
  async update(
    code: string,
    mutate: (room: SharedRoom) => void,
  ): Promise<SharedRoom> {
    const path = this.roomPath(code);
    for (let attempt = 0; attempt < 8; attempt++) {
      const current = await this.read(path);
      if (!current)
        throw new Error("Không tìm thấy phòng. Kiểm tra lại mã mời.");
      const document = JSON.parse(current.text) as RoomDocument;
      if (document.expiresAt < Date.now())
        throw new Error("Phòng đã hết hạn. Hãy tạo phòng mới.");
      const room = document.room;
      const before = JSON.stringify(room);
      mutate(room);
      if (JSON.stringify(room) === before) return room;
      room.revision++;
      try {
        await put(
          path,
          JSON.stringify({
            expiresAt: Date.now() + ROOM_LIFETIME,
            room,
          } satisfies RoomDocument),
          {
            access: "private",
            addRandomSuffix: false,
            allowOverwrite: true,
            ifMatch: current.etag,
            contentType: "application/json",
            cacheControlMaxAge: 60,
            ttlDays: 1,
            abortSignal: AbortSignal.timeout(10000),
          },
        );
        return room;
      } catch (error) {
        if (!(error instanceof BlobPreconditionFailedError)) throw error;
      }
    }
    throw new Error("Phòng đang cập nhật. Vui lòng thử lại thao tác.");
  }
  async readAudio(key: string): Promise<string | null> {
    const current = await this.read(this.audioPath(key));
    if (!current) return null;
    const document = JSON.parse(current.text) as AudioDocument;
    return document.expiresAt >= Date.now() ? document.audio : null;
  }
  async writeAudio(key: string, audio: string): Promise<void> {
    await put(
      this.audioPath(key),
      JSON.stringify({
        expiresAt: Date.now() + AUDIO_LIFETIME,
        audio,
      } satisfies AudioDocument),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: "application/json",
        cacheControlMaxAge: 60,
        ttlDays: 1,
        abortSignal: AbortSignal.timeout(10000),
      },
    );
  }
}
