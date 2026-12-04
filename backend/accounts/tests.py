"""
Automated Tests for Accounts, JWT Auth, Real User Verification, and Role-Based Access Control.
"""

from django.conf import settings
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

User = get_user_model()


class AccountsAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = '/api/pet-adoption/auth/register/'
        self.verify_url = '/api/pet-adoption/auth/verify/'
        self.login_url = '/api/pet-adoption/auth/login/'

    def test_on_demand_database_connection_setting(self):
        """Ensure DB connections are per-request (CONN_MAX_AGE = 0), not persistent idle connections."""
        self.assertEqual(settings.DATABASES['default']['CONN_MAX_AGE'], 0)

    def test_user_registration_and_real_user_verification(self):
        """Test registration creates unverified customer, blocks login until verified, then issues tokens."""
        reg_payload = {
            "email": "customer@example.com",
            "password": "Password123!",
            "first_name": "Alice",
            "last_name": "Smith",
            "role": "SHOP_OWNER"  # Attempted role escalation must be ignored
        }
        res = self.client.post(self.register_url, reg_payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertFalse(res.data['user']['is_verified'])
        self.assertEqual(res.data['user']['role'], User.Role.CUSTOMER)
        self.assertNotIn('tokens', res.data)
        verification_code = res.data['verification_code']

        # Unverified login must be rejected with verification prompt
        blocked_login = self.client.post(self.login_url, {
            "email": "customer@example.com",
            "password": "Password123!"
        }, format='json')
        self.assertEqual(blocked_login.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(blocked_login.data['requires_verification'])

        # Unverified user cannot access protected catalog API even if force-authenticated
        unverified_user = User.objects.get(email="customer@example.com")
        self.client.force_authenticate(user=unverified_user)
        catalog_res = self.client.get('/api/pet-adoption/pets/catalog/')
        self.assertEqual(catalog_res.status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(user=None)

        # Verify real user
        verify_payload = {
            "email": "customer@example.com",
            "code": verification_code
        }
        v_res = self.client.post(self.verify_url, verify_payload, format='json')
        self.assertEqual(v_res.status_code, status.HTTP_200_OK)
        self.assertTrue(v_res.data['data']['is_verified'])
        self.assertIn('access', v_res.data['data'])

        # Check DB state and access after verification
        unverified_user.refresh_from_db()
        self.assertTrue(unverified_user.is_verified)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {v_res.data['data']['access']}")
        authed_catalog = self.client.get('/api/pet-adoption/pets/catalog/')
        self.assertEqual(authed_catalog.status_code, status.HTTP_200_OK)

    def test_role_based_access_for_admin_endpoints(self):
        """Only verified Shop Owners / Admins can access admin analytics, users, and admin orders."""
        customer = User.objects.create_user(
            email="buyer@example.com",
            password="Password123!",
            role=User.Role.CUSTOMER,
            is_verified=True
        )
        owner = User.objects.create_user(
            email="owner@petshop.com",
            password="ShopPassword123!",
            role=User.Role.SHOP_OWNER,
            is_verified=True
        )

        # Customer blocked from admin endpoints
        self.client.force_authenticate(user=customer)
        self.assertEqual(self.client.get('/api/pet-adoption/analytics/dashboard/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get('/api/pet-adoption/adoptions/admin/all/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get('/api/pet-adoption/auth/users/').status_code, status.HTTP_403_FORBIDDEN)

        # Shop Owner allowed on admin endpoints
        self.client.force_authenticate(user=owner)
        self.assertEqual(self.client.get('/api/pet-adoption/analytics/dashboard/').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get('/api/pet-adoption/adoptions/admin/all/').status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get('/api/pet-adoption/auth/users/').status_code, status.HTTP_200_OK)

    def test_jwt_token_claims_contain_role_and_verification_state(self):
        """Test JWT token payload contains domain role and verified status."""
        User.objects.create_user(
            email="owner@petshop.com",
            password="ShopPassword123!",
            role=User.Role.SHOP_OWNER,
            is_verified=True
        )
        login_res = self.client.post(self.login_url, {
            "email": "owner@petshop.com",
            "password": "ShopPassword123!"
        }, format='json')

        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', login_res.data)
        self.assertIn('refresh', login_res.data)
        self.assertEqual(login_res.data['user']['role'], 'SHOP_OWNER')
        self.assertTrue(login_res.data['user']['is_shop_owner'])
        self.assertTrue(login_res.data['user']['is_verified'])
