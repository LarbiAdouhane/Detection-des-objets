import cv2
from ultralytics import YOLO




im = cv2.VideoCapture(0)
print(" open camera ")

model = YOLO('yolov8n.pt')
print("YOLO model loaded")

while True:
    ret, frame = im.read()
    if not ret  : 
        print("Failed to grab frame")
        break
    results = model(frame, verbose=False)
    annotated_frame = results[0].plot()
    cv2.imshow("YOLO Webcam", annotated_frame)
    print(results)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

im.release()
cv2.destroyAllWindows()



 

