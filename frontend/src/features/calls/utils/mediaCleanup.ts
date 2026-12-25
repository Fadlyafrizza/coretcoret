export function stopTrack(track: MediaStreamTrack | null | undefined): void {
  if (track && track.readyState !== 'ended') {
    track.stop()
  }
}

export function stopTracks(stream: MediaStream | null | undefined): void {
  if (!stream) {
    return
  }

  stream.getTracks().forEach((track) => stopTrack(track))
}

export function closePeerConnection(pc: RTCPeerConnection | null | undefined): void {
  if (!pc) {
    return
  }

  pc.onnegotiationneeded = null
  pc.onicecandidate = null
  pc.ontrack = null
  pc.onconnectionstatechange = null
  pc.oniceconnectionstatechange = null

  if (pc.signalingState !== 'closed') {
    pc.close()
  }
}
