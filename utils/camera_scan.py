import cv2

def main():
	print("Scanning camera indices 0..10 (OpenCV)")
	for idx in range(0, 11):
		cap = cv2.VideoCapture(idx, cv2.CAP_ANY)
		if cap is None or not cap.isOpened():
			print(f"[{idx}] not available")
			continue
		ret, frame = cap.read()
		if ret and frame is not None:
			h, w = frame.shape[:2]
			print(f"[{idx}] OK - {w}x{h}")
		else:
			print(f"[{idx}] opened but no frame")
		cap.release()

if __name__ == "__main__":
	main()
