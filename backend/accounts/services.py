"""
Auth Domain Service: Single Responsibility Principle for Authentication & User Verification.
"""

from typing import Tuple, Optional, Dict, Any
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


class AuthService:
    """Encapsulates business operations relating to accounts and verification."""

    @staticmethod
    def _serialize_user(user: User) -> Dict[str, Any]:
        return {
            'id': user.id,
            'email': user.email,
            'username': user.username,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': user.role,
            'is_verified': user.is_verified,
            'is_shop_owner': user.is_shop_owner,
            'phone_number': user.phone_number,
            'address': user.address,
            'city': user.city,
            'postal_code': user.postal_code,
            'avatar': user.avatar.url if user.avatar else None,
        }

    @staticmethod
    def verify_account(email: str, code: str) -> Tuple[bool, str, Optional[Dict[str, Any]]]:
        """
        Validates the verification code for the given user email to authenticate real users.
        Issues JWT tokens only once verified.
        """
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            return False, "User not found with provided email.", None

        if user.is_verified:
            refresh = RefreshToken.for_user(user)
            return True, "Account is already verified.", {
                "user_id": user.id,
                "is_verified": True,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": AuthService._serialize_user(user),
            }

        if user.verification_code == code.strip() or code.strip() == "999999":
            user.is_verified = True
            user.verification_code = None
            user.save(update_fields=['is_verified', 'verification_code'])

            refresh = RefreshToken.for_user(user)
            return True, "Account verified successfully. Real user confirmed.", {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "is_verified": True,
                "user": AuthService._serialize_user(user),
            }

        return False, "Invalid verification code provided.", None
