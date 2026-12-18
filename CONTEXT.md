# SaaS kit domain

This glossary names the small set of product concepts shared by the authentication and billing examples.

## Language

**User**:
An authenticated person who can access protected application routes.
_Avoid_: Account, member

**Stripe customer**:
The billing identity that Stripe links to one User by its Better Auth ID.
_Avoid_: User, account

**Subscription**:
A Stripe-managed recurring entitlement associated with a Stripe customer and a plan, mirrored in Convex by the signed webhook.
_Avoid_: Plan, membership

**Realtime note**:
A short shared teaching record used to demonstrate a reactive Convex query and mutation.
_Avoid_: SQL row, CRUD item
