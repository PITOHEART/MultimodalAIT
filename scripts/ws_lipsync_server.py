import asyncio
import json
import math
from collections import deque

import numpy as np
import sounddevice as sd
import websockets

SAMPLE_RATE = 16000
BLOCK_SIZE = 1024
CHANNELS = 1
WS_HOST = "127.0.0.1"
WS_PORT = 8765


class LipSyncStreamer:
	def __init__(self):
		self.clients = set()
		self.audio_queue: asyncio.Queue[np.ndarray] = asyncio.Queue(maxsize=8)
		self.rms_history = deque(maxlen=50)

	async def audio_loop(self) -> None:
		loop = asyncio.get_event_loop()

		def callback(indata, frames, time, status):
			if status:
				return
			# mono float32 array copy to avoid referencing stream buffer
			self.audio_queue.put_nowait(indata.copy())

		stream = sd.InputStream(
			samplerate=SAMPLE_RATE,
			channels=CHANNELS,
			blocksize=BLOCK_SIZE,
			dtype="float32",
			callback=callback,
		)
		with stream:
			while True:
				block = await self.audio_queue.get()
				# Compute RMS
				rms = float(np.sqrt(np.mean(np.square(block), dtype=np.float64)))
				self.rms_history.append(rms)
				# Adaptive normalization based on recent history
				peak = max(self.rms_history) if self.rms_history else 1e-6
				value = min(rms / (peak + 1e-6), 1.0)
				await self.broadcast({"type": "lip", "value": value})
				await asyncio.sleep(1 / 30)

	async def ws_handler(self, websocket):
		self.clients.add(websocket)
		try:
			await websocket.send(json.dumps({"type": "hello", "message": "lipsync-server"}))
			async for _ in websocket:
				# The server is push-based; ignore any incoming data for now
				pass
		except websockets.ConnectionClosed:
			pass
		finally:
			self.clients.discard(websocket)

	async def broadcast(self, data: dict) -> None:
		if not self.clients:
			return
		message = json.dumps(data)
		await asyncio.gather(*[client.send(message) for client in list(self.clients)], return_exceptions=True)


async def main():
	streamer = LipSyncStreamer()
	server = await websockets.serve(streamer.ws_handler, WS_HOST, WS_PORT)
	print(f"[lipsync] WebSocket: ws://{WS_HOST}:{WS_PORT}")
	try:
		await streamer.audio_loop()
	finally:
		server.close()
		await server.wait_closed()


if __name__ == "__main__":
	asyncio.run(main())
