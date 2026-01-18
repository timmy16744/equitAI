"""
Unified LLM Client - Multi-provider AI model abstraction

Supports:
- Anthropic (Claude)
- OpenAI (GPT)
- Google (Gemini)
"""

import asyncio
import os
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any

import structlog

logger = structlog.get_logger()

# Environment variable names for API keys
ENV_VAR_NAMES = {
    "anthropic": "ANTHROPIC_API_KEY",
    "openai": "OPENAI_API_KEY",
    "google": "GOOGLE_API_KEY",
}


class LLMProvider(str, Enum):
    """Supported LLM providers."""
    ANTHROPIC = "anthropic"
    OPENAI = "openai"
    GOOGLE = "google"


@dataclass
class LLMModel:
    """Model definition with provider and capabilities."""
    provider: LLMProvider
    model_id: str
    display_name: str
    max_tokens: int = 4096
    supports_vision: bool = False
    supports_tools: bool = True
    cost_per_1k_input: float = 0.0
    cost_per_1k_output: float = 0.0


# Available models by provider
AVAILABLE_MODELS: dict[LLMProvider, list[LLMModel]] = {
    LLMProvider.ANTHROPIC: [
        LLMModel(
            provider=LLMProvider.ANTHROPIC,
            model_id="claude-opus-4-5-20250929",
            display_name="Claude Opus 4.5",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.015,
            cost_per_1k_output=0.075,
        ),
        LLMModel(
            provider=LLMProvider.ANTHROPIC,
            model_id="claude-sonnet-4-5-20250929",
            display_name="Claude Sonnet 4.5",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.003,
            cost_per_1k_output=0.015,
        ),
        LLMModel(
            provider=LLMProvider.ANTHROPIC,
            model_id="claude-3-5-haiku-20241022",
            display_name="Claude 3.5 Haiku",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.001,
            cost_per_1k_output=0.005,
        ),
    ],
    LLMProvider.OPENAI: [
        LLMModel(
            provider=LLMProvider.OPENAI,
            model_id="gpt-4.1-2025-04-14",
            display_name="GPT-4.1",
            max_tokens=16384,
            supports_vision=True,
            cost_per_1k_input=0.002,
            cost_per_1k_output=0.008,
        ),
        LLMModel(
            provider=LLMProvider.OPENAI,
            model_id="gpt-4.1-mini-2025-04-14",
            display_name="GPT-4.1 Mini",
            max_tokens=16384,
            supports_vision=True,
            cost_per_1k_input=0.0004,
            cost_per_1k_output=0.0016,
        ),
        LLMModel(
            provider=LLMProvider.OPENAI,
            model_id="gpt-4.1-nano-2025-04-14",
            display_name="GPT-4.1 Nano",
            max_tokens=16384,
            supports_vision=True,
            cost_per_1k_input=0.0001,
            cost_per_1k_output=0.0004,
        ),
        LLMModel(
            provider=LLMProvider.OPENAI,
            model_id="o3-2025-04-16",
            display_name="o3",
            max_tokens=100000,
            supports_vision=True,
            cost_per_1k_input=0.010,
            cost_per_1k_output=0.040,
        ),
        LLMModel(
            provider=LLMProvider.OPENAI,
            model_id="o4-mini-2025-04-16",
            display_name="o4-mini",
            max_tokens=100000,
            supports_vision=True,
            cost_per_1k_input=0.00110,
            cost_per_1k_output=0.0044,
        ),
    ],
    LLMProvider.GOOGLE: [
        LLMModel(
            provider=LLMProvider.GOOGLE,
            model_id="gemini-2.5-pro",
            display_name="Gemini 2.5 Pro",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.00125,
            cost_per_1k_output=0.005,
        ),
        LLMModel(
            provider=LLMProvider.GOOGLE,
            model_id="gemini-2.5-flash",
            display_name="Gemini 2.5 Flash",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.000075,
            cost_per_1k_output=0.0003,
        ),
        LLMModel(
            provider=LLMProvider.GOOGLE,
            model_id="gemini-2.0-flash",
            display_name="Gemini 2.0 Flash",
            max_tokens=8192,
            supports_vision=True,
            cost_per_1k_input=0.0001,
            cost_per_1k_output=0.0004,
        ),
    ],
}


def get_model(provider: LLMProvider | str, model_id: str) -> LLMModel | None:
    """Get model definition by provider and model ID."""
    if isinstance(provider, str):
        provider = LLMProvider(provider)

    for model in AVAILABLE_MODELS.get(provider, []):
        if model.model_id == model_id:
            return model
    return None


def get_models_for_provider(provider: LLMProvider | str) -> list[LLMModel]:
    """Get all available models for a provider."""
    if isinstance(provider, str):
        provider = LLMProvider(provider)
    return AVAILABLE_MODELS.get(provider, [])


def get_all_models() -> dict[str, list[dict]]:
    """Get all available models grouped by provider for API/frontend use."""
    result = {}
    for provider, models in AVAILABLE_MODELS.items():
        result[provider.value] = [
            {
                "model_id": m.model_id,
                "display_name": m.display_name,
                "max_tokens": m.max_tokens,
                "supports_vision": m.supports_vision,
                "cost_per_1k_input": m.cost_per_1k_input,
                "cost_per_1k_output": m.cost_per_1k_output,
            }
            for m in models
        ]
    return result


@dataclass
class LLMResponse:
    """Standardized response from any LLM provider."""
    content: str
    model: str
    provider: LLMProvider
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    latency_ms: float = 0.0
    raw_response: Any = None


@dataclass
class LLMConfig:
    """Configuration for LLM client."""
    provider: LLMProvider
    model_id: str
    api_key: str
    max_tokens: int = 4000
    temperature: float = 0.7
    timeout: int = 60
    max_retries: int = 3


class BaseLLMClient(ABC):
    """Abstract base class for LLM provider clients."""

    def __init__(self, config: LLMConfig):
        self.config = config
        self._client = None

    @abstractmethod
    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        """Generate a completion from the model."""
        pass

    @abstractmethod
    async def close(self):
        """Close the client connection."""
        pass


class AnthropicLLMClient(BaseLLMClient):
    """Anthropic Claude client implementation."""

    async def _get_client(self):
        if self._client is None:
            try:
                from anthropic import AsyncAnthropic
                self._client = AsyncAnthropic(api_key=self.config.api_key)
            except ImportError:
                raise ImportError("anthropic package not installed. Run: pip install anthropic")
        return self._client

    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        import time
        start = time.time()

        client = await self._get_client()

        kwargs = {
            "model": self.config.model_id,
            "messages": messages,
            "max_tokens": max_tokens or self.config.max_tokens,
        }

        if system:
            kwargs["system"] = system
        if temperature is not None:
            kwargs["temperature"] = temperature

        response = await client.messages.create(**kwargs)

        latency = (time.time() - start) * 1000

        return LLMResponse(
            content=response.content[0].text if response.content else "",
            model=self.config.model_id,
            provider=LLMProvider.ANTHROPIC,
            input_tokens=response.usage.input_tokens,
            output_tokens=response.usage.output_tokens,
            total_tokens=response.usage.input_tokens + response.usage.output_tokens,
            latency_ms=latency,
            raw_response=response,
        )

    async def close(self):
        if self._client:
            await self._client.close()
            self._client = None


class OpenAILLMClient(BaseLLMClient):
    """OpenAI GPT client implementation."""

    async def _get_client(self):
        if self._client is None:
            try:
                from openai import AsyncOpenAI
                self._client = AsyncOpenAI(api_key=self.config.api_key)
            except ImportError:
                raise ImportError("openai package not installed. Run: pip install openai")
        return self._client

    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        import time
        start = time.time()

        client = await self._get_client()

        # OpenAI uses system message in the messages array
        full_messages = []
        if system:
            full_messages.append({"role": "system", "content": system})
        full_messages.extend(messages)

        response = await client.chat.completions.create(
            model=self.config.model_id,
            messages=full_messages,
            max_tokens=max_tokens or self.config.max_tokens,
            temperature=temperature if temperature is not None else self.config.temperature,
        )

        latency = (time.time() - start) * 1000

        return LLMResponse(
            content=response.choices[0].message.content or "",
            model=self.config.model_id,
            provider=LLMProvider.OPENAI,
            input_tokens=response.usage.prompt_tokens if response.usage else 0,
            output_tokens=response.usage.completion_tokens if response.usage else 0,
            total_tokens=response.usage.total_tokens if response.usage else 0,
            latency_ms=latency,
            raw_response=response,
        )

    async def close(self):
        if self._client:
            await self._client.close()
            self._client = None


class GoogleLLMClient(BaseLLMClient):
    """Google Gemini client implementation."""

    async def _get_client(self):
        if self._client is None:
            try:
                from google import genai
                self._client = genai.Client(api_key=self.config.api_key)
            except ImportError:
                raise ImportError("google-genai package not installed. Run: pip install google-genai")
        return self._client

    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        import time
        from google.genai import types

        start = time.time()
        client = await self._get_client()

        # Convert messages to Gemini format
        contents = []
        for msg in messages:
            role = "user" if msg["role"] == "user" else "model"
            contents.append(types.Content(
                role=role,
                parts=[types.Part.from_text(msg["content"])]
            ))

        # Build config
        config = types.GenerateContentConfig(
            max_output_tokens=max_tokens or self.config.max_tokens,
            temperature=temperature if temperature is not None else self.config.temperature,
        )
        if system:
            config.system_instruction = system

        response = await client.aio.models.generate_content(
            model=self.config.model_id,
            contents=contents,
            config=config,
        )

        latency = (time.time() - start) * 1000

        # Extract token counts from usage metadata
        input_tokens = 0
        output_tokens = 0
        if response.usage_metadata:
            input_tokens = response.usage_metadata.prompt_token_count or 0
            output_tokens = response.usage_metadata.candidates_token_count or 0

        return LLMResponse(
            content=response.text or "",
            model=self.config.model_id,
            provider=LLMProvider.GOOGLE,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=input_tokens + output_tokens,
            latency_ms=latency,
            raw_response=response,
        )

    async def close(self):
        self._client = None


class MockLLMClient(BaseLLMClient):
    """Mock client for testing without API keys."""

    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        await asyncio.sleep(0.1)  # Simulate latency

        mock_response = {
            "outlook": "neutral",
            "confidence": 0.65,
            "timeframe": "1month",
            "specific_predictions": {
                "note": "Mock response - no API key configured"
            },
            "reasoning": "This is a mock response for development/testing.",
            "key_factors": ["Mock data"],
            "uncertainties": ["No real analysis performed"],
        }

        import json
        return LLMResponse(
            content=json.dumps(mock_response, indent=2),
            model="mock",
            provider=self.config.provider,
            input_tokens=100,
            output_tokens=50,
            total_tokens=150,
            latency_ms=100.0,
        )

    async def close(self):
        pass


def create_llm_client(config: LLMConfig) -> BaseLLMClient:
    """Factory function to create appropriate LLM client based on provider."""

    # Return mock client if no API key
    if not config.api_key:
        logger.warning(
            "No API key configured, using mock client",
            provider=config.provider.value,
        )
        return MockLLMClient(config)

    if config.provider == LLMProvider.ANTHROPIC:
        return AnthropicLLMClient(config)
    elif config.provider == LLMProvider.OPENAI:
        return OpenAILLMClient(config)
    elif config.provider == LLMProvider.GOOGLE:
        return GoogleLLMClient(config)
    else:
        raise ValueError(f"Unsupported provider: {config.provider}")


class UnifiedLLMClient:
    """
    Unified client that manages multiple provider clients.

    This is the main entry point for agents to use LLM capabilities.
    It handles provider selection, API key management, and provides
    a consistent interface regardless of the underlying provider.
    """

    def __init__(self, settings_manager=None):
        self._settings = settings_manager
        self._clients: dict[str, BaseLLMClient] = {}
        self._default_provider = LLMProvider.ANTHROPIC
        self._default_model = "claude-sonnet-4-5-20250929"

    async def _get_api_key(self, provider: LLMProvider) -> str:
        """
        Get API key for provider.

        Priority:
        1. Environment variable (ANTHROPIC_API_KEY, OPENAI_API_KEY, GOOGLE_API_KEY)
        2. Database settings
        """
        # Check environment variable first
        env_var = ENV_VAR_NAMES.get(provider.value)
        if env_var:
            env_key = os.environ.get(env_var)
            if env_key:
                logger.debug("Using API key from environment", provider=provider.value)
                return env_key

        # Fall back to database settings
        if not self._settings:
            return ""

        key_map = {
            LLMProvider.ANTHROPIC: "anthropic_api_key",
            LLMProvider.OPENAI: "openai_api_key",
            LLMProvider.GOOGLE: "google_api_key",
        }

        setting_key = key_map.get(provider)
        if not setting_key:
            return ""

        setting = await self._settings.get_setting("api_config", setting_key)
        return setting.value if setting else ""

    async def _get_client(
        self,
        provider: LLMProvider | str,
        model_id: str,
    ) -> BaseLLMClient:
        """Get or create a client for the specified provider/model."""
        if isinstance(provider, str):
            provider = LLMProvider(provider)

        cache_key = f"{provider.value}:{model_id}"

        if cache_key not in self._clients:
            api_key = await self._get_api_key(provider)

            config = LLMConfig(
                provider=provider,
                model_id=model_id,
                api_key=api_key,
            )

            self._clients[cache_key] = create_llm_client(config)

        return self._clients[cache_key]

    async def complete(
        self,
        messages: list[dict],
        system: str | None = None,
        provider: LLMProvider | str | None = None,
        model: str | None = None,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResponse:
        """
        Generate a completion using the specified or default provider/model.

        Args:
            messages: List of message dicts with 'role' and 'content'
            system: System prompt
            provider: LLM provider (anthropic, openai, google)
            model: Model ID (e.g., 'claude-sonnet-4-5-20250929')
            max_tokens: Maximum tokens to generate
            temperature: Sampling temperature

        Returns:
            LLMResponse with content and metadata
        """
        provider = provider or self._default_provider
        model = model or self._default_model

        if isinstance(provider, str):
            provider = LLMProvider(provider)

        client = await self._get_client(provider, model)

        try:
            response = await client.complete(
                messages=messages,
                system=system,
                max_tokens=max_tokens,
                temperature=temperature,
            )

            logger.info(
                "LLM completion successful",
                provider=provider.value,
                model=model,
                input_tokens=response.input_tokens,
                output_tokens=response.output_tokens,
                latency_ms=response.latency_ms,
            )

            return response

        except Exception as e:
            logger.error(
                "LLM completion failed",
                provider=provider.value,
                model=model,
                error=str(e),
            )
            raise

    async def close(self):
        """Close all client connections."""
        for client in self._clients.values():
            await client.close()
        self._clients.clear()
