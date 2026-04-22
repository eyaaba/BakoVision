import torch
from torchvision import models, transforms
from PIL import Image

# -------------------------
# SETTINGS
# -------------------------
model_path = "bako_model_aug.pth"  # make sure this matches your trained model
device = torch.device("cpu")

num_classes = 5

# ⚠️ MUST match training order (PRINT train_dataset.classes to confirm!)
class_names = ['battery', 'motor', 'radiator', 'suspension', 'wheel']

threshold = 0.6  # slightly lower for better detection

# -------------------------
# LOAD MODEL
# -------------------------
model = models.mobilenet_v2(weights=None)
model.classifier[1] = torch.nn.Linear(model.last_channel, num_classes)

model.load_state_dict(torch.load(model_path, map_location=device))
model = model.to(device)
model.eval()

# -------------------------
# TRANSFORMS (FIXED ✅)
# -------------------------
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# -------------------------
# PREDICTION FUNCTION
# -------------------------
def predict_image(image_path):
    try:
        image = Image.open(image_path).convert('RGB')
    except Exception as e:
        return {"error": str(e)}

    image = transform(image).unsqueeze(0).to(device)

    with torch.no_grad():
        outputs = model(image)
        probs = torch.softmax(outputs, dim=1)

        confidence, pred_idx = torch.max(probs, 1)
        confidence_value = confidence.item()
        predicted_class = class_names[pred_idx.item()]

    # Optional: show all probabilities (for debugging)
    all_probs = {
        class_names[i]: round(probs[0][i].item(), 3)
        for i in range(len(class_names))
    }

    if confidence_value < threshold:
        return {
            "prediction": "unknown",
            "confidence": confidence_value,
            "all_probs": all_probs
        }

    return {
        "prediction": predicted_class,
        "confidence": confidence_value,
        "all_probs": all_probs
    }

