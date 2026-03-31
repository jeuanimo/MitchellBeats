"""
Shared validation and helper functions used across apps.
Centralizes business logic to avoid duplication.
"""
from typing import Optional


def to_bool(value: Optional[str]) -> Optional[bool]:
    """
    Convert string to boolean.
    
    Args:
        value: String representation ("true", "1", "yes", etc.)
        
    Returns:
        True/False or None if ambiguous.
    """
    if value is None:
        return None
    v = value.strip().lower()
    if v in {"1", "true", "yes", "y"}:
        return True
    if v in {"0", "false", "no", "n"}:
        return False
    return None
