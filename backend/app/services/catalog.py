from app.schemas import ModelOption


MODEL_OPTIONS = [
    ModelOption(id="qwen3-vl-plus", label="Qwen3 VL Plus", default=True),
    ModelOption(id="qwen3.5-plus", label="Qwen3.5 Plus", default=False),
]

MODEL_IDS = {item.id for item in MODEL_OPTIONS}
