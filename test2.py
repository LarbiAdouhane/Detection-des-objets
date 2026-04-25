import cv2
import os
import xml.etree.ElementTree as ET
from ultralytics import YOLO

# =========================
# 1. VIDEO LOCALE (IMPORTANT)
# =========================
video_path = "video.mp4"   # 👉 ta vidéo déjà dans le dossier
print(" tester le vedio et exist ")
if not os.path.exists(video_path):
    raise FileNotFoundError("❌ video.mp4 introuvable dans le dossier")

print(" load yolo ")
model = YOLO("yolov8n.pt")  # ou best.pt custom
classes = model.names

# =========================
# 3. XML ROOT
# =========================
root = ET.Element("dataset")

# =========================
# 4. ADD XML FUNCTION
# =========================
def add_xml(frame_id, name, x1, y1, x2, y2, conf):

    image = ET.SubElement(root, "image", id=str(frame_id))
    obj = ET.SubElement(image, "object")

    ET.SubElement(obj, "name").text = name
    ET.SubElement(obj, "confidence").text = f"{conf:.2f}"

    bbox = ET.SubElement(obj, "bndbox")
    ET.SubElement(bbox, "xmin").text = str(x1)
    ET.SubElement(bbox, "ymin").text = str(y1)
    ET.SubElement(bbox, "xmax").text = str(x2)
    ET.SubElement(bbox, "ymax").text = str(y2)

# =========================
# 5. PRETTY XML FORMAT FIXED
# =========================
def indent_xml(elem, level=0):
    i = "\n" + level * "  "

    if len(elem):
        if not elem.text or not elem.text.strip():
            elem.text = i + "  "

        for child in elem:
            indent_xml(child, level + 1)

        if not child.tail or not child.tail.strip():
            child.tail = i

    if level and (not elem.tail or not elem.tail.strip()):
        elem.tail = i

# =========================
# 6. OPEN VIDEO
# =========================
cap = cv2.VideoCapture(video_path)

frame_id = 0

# =========================
# 7. MAIN LOOP
# =========================
while True:

    ret, frame = cap.read()
    if not ret:
        break

    # =========================
    # YOLO INFERENCE
    # =========================
    results = model(frame)[0]

    for box in results.boxes:

        conf = float(box.conf[0])
        if conf < 0.4:
            continue

        x1, y1, x2, y2 = map(int, box.xyxy[0])
        cls_id = int(box.cls[0])
        name = classes[cls_id]

        # =========================
        # DRAW BOX
        # =========================
        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)

        label = f"{name} {conf:.2f}"
        cv2.putText(frame, label,
                    (x1, y1 - 10),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.6,
                    (0, 255, 0),
                    2)

        # =========================
        # SAVE TO XML
        # =========================
        add_xml(frame_id, name, x1, y1, x2, y2, conf)

    # =========================
    # SHOW FRAME
    # =========================
    cv2.imshow("YOLO Detection Pipeline", frame)

    frame_id += 1

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# =========================
# 8. CLEAN UP
# =========================
cap.release()
cv2.destroyAllWindows()

# =========================
# 9. SAVE XML FILE
# =========================
indent_xml(root)

tree = ET.ElementTree(root)
tree.write("result.xml", encoding="utf-8", xml_declaration=True)

print("✔ Terminé : result.xml généré avec vidéo locale + YOLO")