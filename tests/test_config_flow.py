import pytest
from unittest.mock import patch, MagicMock

from custom_components.kilocalm.config_flow import validate_input, InvalidAuth, CannotConnect
from custom_components.kilocalm.const import CONF_API_KEY, CONF_ENVIRONMENT, ENV_PRODUCTION

@pytest.mark.asyncio
async def test_validate_input_success():
    """Test validate input on success."""
    mock_hass = MagicMock()
    mock_session = MagicMock()
    mock_response = MagicMock()
    mock_response.status = 200
    mock_response.raise_for_status = MagicMock()
    
    # Setup async context manager mock for aiohttp get
    mock_context = MagicMock()
    mock_context.__aenter__.return_value = mock_response
    mock_session.get.return_value = mock_context
    
    data = {
        CONF_API_KEY: "test_key",
        CONF_ENVIRONMENT: ENV_PRODUCTION,
    }

    with patch('custom_components.kilocalm.config_flow.async_get_clientsession', return_value=mock_session):
        result = await validate_input(mock_hass, data)
        assert result["title"] == "KiloCalm"
        mock_session.get.assert_called_once()
        args, kwargs = mock_session.get.call_args
        assert "summary" in args[0]
        assert kwargs["headers"]["Authorization"] == "Bearer test_key"

@pytest.mark.asyncio
async def test_validate_input_invalid_auth():
    """Test validate input on invalid auth (401)."""
    mock_hass = MagicMock()
    mock_session = MagicMock()
    mock_response = MagicMock()
    mock_response.status = 401
    
    mock_context = MagicMock()
    mock_context.__aenter__.return_value = mock_response
    mock_session.get.return_value = mock_context
    
    data = {
        CONF_API_KEY: "wrong_key",
    }

    with patch('custom_components.kilocalm.config_flow.async_get_clientsession', return_value=mock_session):
        with pytest.raises(InvalidAuth):
            await validate_input(mock_hass, data)
