"""
Management command to seed database with rich categories, breeds, pets,
verified adopters, and multiple completed/in-progress adoptions.
"""

from io import BytesIO
from PIL import Image, ImageDraw
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from pets.models import Category, Breed, Pet, PetImage
from pets.image_service import ImageOptimizationService
from orders.models import Order, OrderItem

User = get_user_model()


class Command(BaseCommand):
    help = 'Seeds database with categories, breeds, verified accounts, 16 pets, and multiple adoptions.'

    def _create_mock_image(self, title: str, color_bg: str = '#F43F5E', accent: str = '#FDA4AF') -> SimpleUploadedFile:
        """Generates a clean stylized pet portrait card image for local/server caching."""
        img = Image.new('RGB', (800, 600), color=color_bg)
        draw = ImageDraw.Draw(img)
        draw.ellipse([180, 80, 620, 520], fill=accent)
        draw.ellipse([260, 160, 540, 440], fill='#FFFFFF')
        draw.ellipse([330, 240, 380, 290], fill='#0F172A')
        draw.ellipse([420, 240, 470, 290], fill='#0F172A')
        draw.ellipse([385, 310, 415, 340], fill=color_bg)

        buffer = BytesIO()
        img.save(buffer, format='JPEG', quality=88)
        buffer.seek(0)
        return SimpleUploadedFile(f"{title.lower().replace(' ', '_')}.jpg", buffer.read(), content_type="image/jpeg")

    def handle(self, *args, **options):
        self.stdout.write("Starting Pet Adoption database seeding...")

        # 1. Create / Update Store Owner Admin
        owner, _ = User.objects.get_or_create(
            email="owner@petshop.com",
            defaults={
                "username": "shop_owner",
                "first_name": "Marcus",
                "last_name": "Paws",
                "role": User.Role.SHOP_OWNER,
                "is_verified": True,
                "is_staff": True,
                "is_superuser": True,
                "phone_number": "+1 (555) 234-5678",
                "address": "742 Evergreen Terrace",
                "city": "Springfield",
                "postal_code": "97477"
            }
        )
        owner.is_staff = True
        owner.is_superuser = True
        owner.is_verified = True
        owner.set_password("owner123")
        owner.save()

        # 2. Create Multiple Verified Adopters
        adopters_spec = [
            {
                "email": "customer@example.com",
                "username": "sarah_customer",
                "first_name": "Sarah",
                "last_name": "Jenkins",
                "phone_number": "+1 (555) 876-5432",
                "address": "456 Oak Avenue",
                "city": "Metropolis",
                "postal_code": "62960",
            },
            {
                "email": "david@example.com",
                "username": "david_miller",
                "first_name": "David",
                "last_name": "Miller",
                "phone_number": "+1 (555) 391-4402",
                "address": "89 Maple Court",
                "city": "Portland",
                "postal_code": "97205",
            },
            {
                "email": "emily@example.com",
                "username": "emily_chen",
                "first_name": "Emily",
                "last_name": "Chen",
                "phone_number": "+1 (555) 602-8814",
                "address": "210 Willow Lane",
                "city": "Austin",
                "postal_code": "78701",
            },
        ]

        adopters = {}
        for spec in adopters_spec:
            user, created = User.objects.get_or_create(
                email=spec["email"],
                defaults={
                    **spec,
                    "role": User.Role.CUSTOMER,
                    "is_verified": True,
                }
            )
            if created:
                user.set_password("customer123")
                user.save()
            adopters[spec["email"]] = user

        # 3. Create Categories
        categories_data = [
            {"name": "Dogs", "slug": "dogs", "icon": "Dog", "desc": "Loyal, energetic, and loving companions."},
            {"name": "Cats", "slug": "cats", "icon": "Cat", "desc": "Independent, playful, and affectionate felines."},
            {"name": "Birds", "slug": "birds", "icon": "Feather", "desc": "Vibrant, singing, and social feathered friends."},
            {"name": "Small Pets", "slug": "small-pets", "icon": "Rabbit", "desc": "Gentle bunnies, hamsters, and guinea pigs."},
            {"name": "Exotic & Turtles", "slug": "exotic-pets", "icon": "Turtle", "desc": "Calm, easy-care turtles and gentle reptiles."},
        ]

        cats_map = {}
        for cat in categories_data:
            c, _ = Category.objects.get_or_create(
                slug=cat['slug'],
                defaults={'name': cat['name'], 'description': cat['desc'], 'icon': cat['icon']}
            )
            cats_map[cat['slug']] = c

        # 4. Create Breeds
        breeds_data = [
            ("dogs", "Golden Retriever"),
            ("dogs", "French Bulldog"),
            ("dogs", "German Shepherd"),
            ("dogs", "Poodle"),
            ("dogs", "Corgi"),
            ("dogs", "Beagle"),
            ("cats", "British Shorthair"),
            ("cats", "Maine Coon"),
            ("cats", "Siamese"),
            ("cats", "Ragdoll"),
            ("birds", "Budgerigar"),
            ("birds", "Cockatiel"),
            ("birds", "Lovebird"),
            ("small-pets", "Holland Lop"),
            ("small-pets", "Syrian Hamster"),
            ("small-pets", "Guinea Pig"),
            ("exotic-pets", "Red-Eared Slider"),
            ("exotic-pets", "Leopard Gecko"),
        ]

        breeds_map = {}
        for cat_slug, bname in breeds_data:
            b, _ = Breed.objects.get_or_create(category=cats_map[cat_slug], name=bname)
            breeds_map[bname] = b

        # 5. Create 16 Pets (11 Available + 5 Adopted)
        pets_to_seed = [
            # Available Pets
            {
                "name": "Milo",
                "category": cats_map["dogs"],
                "breed": breeds_map["Golden Retriever"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.LARGE,
                "age_months": 3,
                "price": Decimal("850.00"),
                "description": "Milo is a cheerful, golden ball of sunshine who loves fetch and gentle belly rubs. Fully vaccinated and vet certified.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#F59E0B",
                "accent": "#FDE68A",
            },
            {
                "name": "Bella",
                "category": cats_map["dogs"],
                "breed": breeds_map["French Bulldog"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 5,
                "price": Decimal("1200.00"),
                "description": "Bella is an affectionate French Bulldog with adorable bat ears. Loves cozy apartment living and evening walks.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#3B82F6",
                "accent": "#BFDBFE",
            },
            {
                "name": "Cooper",
                "category": cats_map["dogs"],
                "breed": breeds_map["Corgi"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.MEDIUM,
                "age_months": 4,
                "price": Decimal("980.00"),
                "description": "Cooper is a bright, playful Pembroke Corgi who already knows sit and paw. Great with families and first-time owners.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#EA580C",
                "accent": "#FED7AA",
            },
            {
                "name": "Daisy",
                "category": cats_map["dogs"],
                "breed": breeds_map["Beagle"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.MEDIUM,
                "age_months": 7,
                "price": Decimal("640.00"),
                "description": "Daisy has a curious nose and the sweetest floppy ears. Friendly with children and other household pets.",
                "is_featured": False,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#D97706",
                "accent": "#FEF3C7",
            },
            {
                "name": "Oliver",
                "category": cats_map["cats"],
                "breed": breeds_map["British Shorthair"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.MEDIUM,
                "age_months": 4,
                "price": Decimal("750.00"),
                "description": "Oliver has a plush silver-blue coat and amber eyes. Calm, dignified, and loves sunlit window perches.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#6366F1",
                "accent": "#C7D2FE",
            },
            {
                "name": "Luna",
                "category": cats_map["cats"],
                "breed": breeds_map["Maine Coon"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.LARGE,
                "age_months": 6,
                "price": Decimal("950.00"),
                "description": "Luna is a gentle giant Maine Coon with tufted ears and a silky long coat. Playful, intelligent, and affectionate.",
                "is_featured": False,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#8B5CF6",
                "accent": "#DDD6FE",
            },
            {
                "name": "Mochi",
                "category": cats_map["cats"],
                "breed": breeds_map["Ragdoll"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.MEDIUM,
                "age_months": 5,
                "price": Decimal("890.00"),
                "description": "Mochi melts right into your arms with sapphire blue eyes and the softest purr. Litter-trained and indoor-ready.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#EC4899",
                "accent": "#FBCFE8",
            },
            {
                "name": "Rio",
                "category": cats_map["birds"],
                "breed": breeds_map["Cockatiel"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.SMALL,
                "age_months": 8,
                "price": Decimal("220.00"),
                "description": "Rio whistles cheerful morning tunes and loves perching on your shoulder while you read.",
                "is_featured": False,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#10B981",
                "accent": "#A7F3D0",
            },
            {
                "name": "Kiwi",
                "category": cats_map["birds"],
                "breed": breeds_map["Lovebird"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 6,
                "price": Decimal("185.00"),
                "description": "Kiwi is a vivid emerald lovebird who enjoys interactive toys, fresh fruit treats, and gentle whistling.",
                "is_featured": False,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#059669",
                "accent": "#6EE7B7",
            },
            {
                "name": "Clover",
                "category": cats_map["small-pets"],
                "breed": breeds_map["Holland Lop"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 2,
                "price": Decimal("140.00"),
                "description": "Clover is a sweet lop-eared bunny with velvety fur who adores fresh leafy greens and gentle head scratches.",
                "is_featured": True,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#F43F5E",
                "accent": "#FECDD3",
            },
            {
                "name": "Shelly",
                "category": cats_map["exotic-pets"],
                "breed": breeds_map["Red-Eared Slider"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 12,
                "price": Decimal("95.00"),
                "description": "Shelly is a calm, active aquatic turtle who loves basking under warm lamps and swimming in clean habitat tanks.",
                "is_featured": False,
                "is_available": True,
                "stock_quantity": 1,
                "color": "#0D9488",
                "accent": "#99F6E4",
            },
            # Already-Adopted Pets (linked to multi-user sample adoption orders)
            {
                "name": "Max",
                "category": cats_map["dogs"],
                "breed": breeds_map["German Shepherd"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.LARGE,
                "age_months": 9,
                "price": Decimal("1100.00"),
                "description": "Max is a loyal, confident German Shepherd puppy adopted into an active hiking family.",
                "is_featured": False,
                "is_available": False,
                "stock_quantity": 0,
                "color": "#78350F",
                "accent": "#FDE68A",
            },
            {
                "name": "Coco",
                "category": cats_map["dogs"],
                "breed": breeds_map["Poodle"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 4,
                "price": Decimal("920.00"),
                "description": "Coco is a hypoallergenic Toy Poodle with bouncy curls, recently welcomed to her forever home.",
                "is_featured": False,
                "is_available": False,
                "stock_quantity": 0,
                "color": "#BE185D",
                "accent": "#FBCFE8",
            },
            {
                "name": "Willow",
                "category": cats_map["cats"],
                "breed": breeds_map["Siamese"],
                "gender": Pet.Gender.FEMALE,
                "size": Pet.Size.SMALL,
                "age_months": 5,
                "price": Decimal("680.00"),
                "description": "Willow is a chatty, affectionate Siamese kitten who loves cozy blankets and warm afternoons.",
                "is_featured": False,
                "is_available": False,
                "stock_quantity": 0,
                "color": "#4F46E5",
                "accent": "#E0E7FF",
            },
            {
                "name": "Sky",
                "category": cats_map["birds"],
                "breed": breeds_map["Budgerigar"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.SMALL,
                "age_months": 4,
                "price": Decimal("110.00"),
                "description": "Sky is a bright azure parakeet who chirps happily every afternoon.",
                "is_featured": False,
                "is_available": False,
                "stock_quantity": 0,
                "color": "#0284C7",
                "accent": "#BAE6FD",
            },
            {
                "name": "Pip",
                "category": cats_map["small-pets"],
                "breed": breeds_map["Guinea Pig"],
                "gender": Pet.Gender.MALE,
                "size": Pet.Size.SMALL,
                "age_months": 3,
                "price": Decimal("85.00"),
                "description": "Pip is a gentle tricolor guinea pig who wheeks excitedly at snack time.",
                "is_featured": False,
                "is_available": False,
                "stock_quantity": 0,
                "color": "#B45309",
                "accent": "#FDE68A",
            },
        ]

        img_service = ImageOptimizationService()
        pets_by_name = {}

        for pet_spec in pets_to_seed:
            color = pet_spec.pop('color')
            accent = pet_spec.pop('accent')
            name = pet_spec['name']
            pet, p_created = Pet.objects.get_or_create(
                name=name,
                owner=owner,
                defaults=pet_spec
            )
            if not p_created and name in ('Max', 'Coco', 'Willow', 'Sky', 'Pip'):
                pet.is_available = False
                pet.stock_quantity = 0
                pet.save(update_fields=['is_available', 'stock_quantity'])

            if not pet.images.exists():
                img_file = self._create_mock_image(name, color_bg=color, accent=accent)
                processed = img_service.process_and_hash(img_file)
                PetImage.objects.create(
                    pet=pet,
                    image=processed['file'],
                    is_primary=True,
                    content_hash=processed['content_hash'],
                    file_size_bytes=processed['file_size']
                )
            pets_by_name[name] = pet

        # 6. Create Multiple Sample Adoptions across Multiple Verified Customers
        sample_adoptions = [
            {
                "order_number": "ADP-202601",
                "customer": adopters["customer@example.com"],
                "pet": pets_by_name["Max"],
                "status": Order.Status.DELIVERED,
                "payment_status": Order.PaymentStatus.PAID,
                "payment_method": Order.PaymentMethod.CARD,
                "transaction_id": "TXN-CARD-884210",
                "tracking_number": "PAW-TRK-10421",
            },
            {
                "order_number": "ADP-202602",
                "customer": adopters["customer@example.com"],
                "pet": pets_by_name["Willow"],
                "status": Order.Status.SHIPPED,
                "payment_status": Order.PaymentStatus.PAID,
                "payment_method": Order.PaymentMethod.CARD,
                "transaction_id": "TXN-CARD-884299",
                "tracking_number": "PAW-TRK-10488",
            },
            {
                "order_number": "ADP-202603",
                "customer": adopters["david@example.com"],
                "pet": pets_by_name["Coco"],
                "status": Order.Status.PROCESSING,
                "payment_status": Order.PaymentStatus.PAID,
                "payment_method": Order.PaymentMethod.CARD,
                "transaction_id": "TXN-CARD-910412",
                "tracking_number": "PAW-TRK-10510",
            },
            {
                "order_number": "ADP-202604",
                "customer": adopters["emily@example.com"],
                "pet": pets_by_name["Sky"],
                "status": Order.Status.DELIVERED,
                "payment_status": Order.PaymentStatus.PAID,
                "payment_method": Order.PaymentMethod.CASH_ON_DELIVERY,
                "transaction_id": "TXN-COD-552100",
                "tracking_number": "PAW-TRK-10544",
            },
            {
                "order_number": "ADP-202605",
                "customer": adopters["david@example.com"],
                "pet": pets_by_name["Pip"],
                "status": Order.Status.CONFIRMED,
                "payment_status": Order.PaymentStatus.PAID,
                "payment_method": Order.PaymentMethod.CARD,
                "transaction_id": "TXN-CARD-920015",
                "tracking_number": "PAW-TRK-10579",
            },
        ]

        for adp in sample_adoptions:
            cust = adp["customer"]
            pet = adp["pet"]
            order, created = Order.objects.get_or_create(
                order_number=adp["order_number"],
                defaults={
                    "customer": cust,
                    "status": adp["status"],
                    "payment_status": adp["payment_status"],
                    "payment_method": adp["payment_method"],
                    "transaction_id": adp["transaction_id"],
                    "total_amount": pet.price,
                    "recipient_name": f"{cust.first_name} {cust.last_name}",
                    "shipping_address": cust.address,
                    "shipping_city": cust.city,
                    "shipping_postal_code": cust.postal_code,
                    "shipping_phone": cust.phone_number,
                    "tracking_number": adp["tracking_number"],
                }
            )
            if created:
                OrderItem.objects.create(
                    order=order,
                    pet=pet,
                    pet_name=pet.name,
                    unit_price=pet.price,
                    quantity=1,
                    subtotal=pet.price
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Pet Adoption DB seeded: {Pet.objects.count()} pets, {Order.objects.count()} adoptions, {User.objects.count()} users."
            )
        )
