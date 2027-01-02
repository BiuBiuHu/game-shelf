"""Presentation metadata for catalog model filters (not a capability leaderboard)."""

# Dates come from provider/official platform announcements. Unverified dates
# remain absent and are listed below known launches, never guessed from a name.
# https://research.meta.ai/blog/muse-glimmer-1-5
# https://openai.com/news/product-releases/
# https://www.anthropic.com/news/models
# https://deepmind.google/models/model-cards/
# https://console.volcengine.com/ark/region:cn-beijing/docs/agent-plan-personal-model-release
RELEASES = {
    # https://spacexsi.com/news/grok-5 (limited beta announcement)
    "grok-5": "2026-12-31",
    # https://huggingface.co/inclusionAI/Ling-3.3-flash (weights Dec 24, public release-day model card Dec 25)
    "ling-3-3-flash": "2026-12-25",
    # https://www.kimi.com/en/blog/kimi-k3-2-flash
    "kimi-k3-2-flash": "2026-12-22",
    # https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview
    "mistral-5-flash": "2026-12-17", "mistral-5-nano": "2026-12-17",
    # https://github.com/Tencent-Hunyuan/Hy4.1-flash
    "hunyuan-hy4-1-flash": "2026-12-24",
    "claude-opus-5-6": "2026-12-21", "claude-sonnet-5-6": "2026-12-21",
    "gemini-helium": "2026-12-18", "muse-glimmer-1-5": "2026-12-18", "deepseek-v4-1-flash-1214": "2026-12-15",
    "gpt-6-3-astra": "2026-12-11", "minimax-m4": "2026-12-08",
    "gemini-4-neon": "2026-11-18", "gpt-6-2-astra": "2026-11-17",
    "gemini-4-hydrogen": "2026-11-12", "gemini-4-carbon": "2026-11-10",
    "claude-fable-5-2": "2026-11-09", "kimi-k3-1-pro": "2026-10-24",
    # https://www.minimax.io/blog/minimax-m31f
    "minimax-m3-1-flash": "2026-10-19",
    # https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/
    "gemini-4-argon": "2026-10-13",
    # https://www.anthropic.com/claude-haiku-5-5
    "claude-haiku-5-5": "2026-10-07",
    "claude-sonnet-5-5": "2026-09-28", "claude-opus-5-5": "2026-09-22",
    "gpt-6-astra": "2026-09-03", "claude-opus-5": "2026-07-24",
    "claude-opus-4-8": "2026-05-28", "claude-opus-4-6": "2026-02-05",
}
VENDORS = {"grok": "SpaceX Super Intelligence", "ling": "inclusionAI", "mistral": "Mistral AI", "hunyuan": "Tencent Hunyuan", "qwen4": "Qwen", "gpt": "OpenAI", "claude": "Anthropic", "gemini": "Google",
           "deepseek": "DeepSeek", "kimi": "Moonshot AI", "minimax": "MiniMax", "muse": "Meta"}
ORDER_LABELS = {
    "en": ("Newest first", "By provider"),
    "zh-Hans": ("最新发布", "按厂商"),
    "zh-Hant": ("最新發布", "按廠商"),
    "es": ("Más recientes", "Por proveedor"),
    "pt": ("Mais recentes", "Por fornecedor"),
    "fr": ("Plus récents", "Par fournisseur"),
    "de": ("Neueste zuerst", "Nach Anbieter"),
    "ja": ("新しい順", "提供元別"),
    "ko": ("최신순", "제공사별"),
    "ar": ("الأحدث أولًا", "حسب المزود"),
    "hi": ("नवीनतम पहले", "प्रदाता के अनुसार"),
    "id": ("Terbaru", "Menurut penyedia"),
    "ru": ("Сначала новые", "По поставщику"),
    "it": ("Più recenti", "Per fornitore"),
    "tr": ("En yeni", "Sağlayıcıya göre"),
}


def newest_models(models):
    return sorted(models, key=lambda slug: RELEASES.get(slug, ""), reverse=True)
