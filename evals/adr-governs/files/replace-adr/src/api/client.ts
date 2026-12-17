export function watchStatus(url: string, onStatus: (status: string) => void): () => void {
	const socket = new WebSocket(url);
	socket.addEventListener("message", (event) => onStatus(String(event.data)));
	return () => socket.close();
}
