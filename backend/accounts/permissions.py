"""
Role-based and verification permissions.
"""

from rest_framework import permissions


class IsVerifiedUser(permissions.BasePermission):
    """Requires user to be authenticated and identity-verified."""
    message = "Please verify your account before accessing this resource."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_verified
        )


class IsShopOwner(permissions.BasePermission):
    """Allows access only to verified users with SHOP_OWNER or ADMIN role."""
    message = "Administrator / Shop Owner privileges are required."

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_verified and
            request.user.is_shop_owner
        )


class IsSelfOrShopOwner(permissions.BasePermission):
    """Allows verified users to access their own records, or allows Shop Owners/Admins full access."""
    message = "You do not have permission to access this resource."

    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated or not request.user.is_verified:
            return False
        if request.user.is_shop_owner:
            return True
        if hasattr(obj, 'customer'):
            return obj.customer == request.user
        if hasattr(obj, 'user'):
            return obj.user == request.user
        return obj == request.user
