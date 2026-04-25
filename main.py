# import cv2
# from ultralytics import YOLO

# model = YOLO("yolov8n.pt")
# video_path = "c:/Users/hp/Videos/2024-04-19 18-56-50.mkv"
# cap = cv2.VideoCapture(video_path)

# # 🔥 Sauvegarde
# fourcc = cv2.VideoWriter_fourcc(*'mp4v')
# out = cv2.VideoWriter('output.mp4', fourcc, 20.0, (640, 480))

# while cap.isOpened():
#     ret, frame = cap.read()
#     if not ret:
#         break

#     results = model(frame)

#     for result in results:
#         for box in result.boxes:
#             x1, y1, x2, y2 = map(int, box.xyxy[0])
#             label = model.names[int(box.cls[0])]

#             cv2.rectangle(frame, (x1, y1), (x2, y2), (0,255,0), 2)
#             cv2.putText(frame, label, (x1, y1-10),
#                         cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,255,0), 2)

#     cv2.imshow("Detection", frame)

#     # 🔥 enregistrer
#     out.write(frame)

#     if cv2.waitKey(1) & 0xFF == ord('q'):
#         break

# cap.release()
# out.release()
# cv2.destroyAllWindows()
#version 2
# import cv2
# import xml.etree.ElementTree as ET
# import numpy as np
# import os

# # 🔹 Charger XML
# def load_products(xml_file):
#     tree = ET.parse(xml_file)
#     root = tree.getroot()

#     products = []

#     for p in root.findall("product"):
#         products.append({
#             "name": p.find("name").text,
#             "image_path": p.find("image").text
#         })

#     return products


# # 🔹 Charger images
# def load_images(products):
#     for p in products:
#         if os.path.exists(p["image_path"]):
#             img = cv2.imread(p["image_path"], 0)  # gris
#             p["img"] = img
#         else:
#             p["img"] = None
#     return products


# # 🔹 vidéo

# video_path = "c:/Users/hp/Videos/2025-07-21 23-36-50.mkv"

# cap = cv2.VideoCapture(video_path)

# #cap = cv2.VideoCapture("video.mp4")

# products = load_images(load_products("produit.xml"))

# while cap.isOpened():
#     ret, frame = cap.read()
#     if not ret:
#         break

#     gray_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

#     for p in products:
#         template = p["img"]
#         if template is None:
#             continue

#         # 🔥 template matching
#         res = cv2.matchTemplate(gray_frame, template, cv2.TM_CCOEFF_NORMED)

#         threshold = 0.6
#         loc = np.where(res >= threshold)

#         for pt in zip(*loc[::-1]):
#             h, w = template.shape

#             cv2.rectangle(frame, pt, (pt[0] + w, pt[1] + h), (0, 255, 0), 2)
#             cv2.putText(frame, p["name"], (pt[0], pt[1] - 10),
#                         cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,255,0), 2)

#     cv2.imshow("Detection", frame)

#     if cv2.waitKey(1) & 0xFF == ord('q'):
#         break

# cap.release()
# cv2.destroyAllWindows()
import cv2
import os
import xml.etree.ElementTree as ET
from ultralytics import YOLO

# =========================
# 1. CONFIG VIDEO YOUTUBE
# =========================
url = "https://youtu.be/GJNjaRJWVP8?si=llPD_L7HehBt1hzd"
video_path = "video2.mp4"

# =========================
# 2. DOWNLOAD VIDEO
# =========================
if not os.path.exists(video_path):
    os.system(f'yt-dlp -f mp4 -o "{video_path}" "{url}"')

# =========================
# 3. LOAD YOLO MODEL
# =========================
model = YOLO("yolov8n.pt")  # ou best.pt custom
classes = model.names

# =========================
# 4. XML ROOT STRUCTURE
# =========================
root = ET.Element("dataset")

# =========================
# 5. ADD DETECTION TO XML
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
# 6. PRETTY XML FORMAT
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
# 7. VIDEO PROCESSING
# =========================
cap = cv2.VideoCapture(video_path)

frame_id = 0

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

cap.release()
cv2.destroyAllWindows()

# =========================
# 8. SAVE XML CLEAN
# =========================
indent_xml(root)

tree = ET.ElementTree(root)
tree.write("result.xml", encoding="utf-8", xml_declaration=True)

print("✔ Terminé : result.xml généré avec YOLO uniquement")