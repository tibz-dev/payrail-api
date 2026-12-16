CREATE TABLE permissions (
    code VARCHAR(80) PRIMARY KEY
);

INSERT INTO permissions (code) VALUES
('team.read'), ('team.manage'), ('roles.read'), ('roles.manage'),
('payments.read'), ('payments.create'), ('ledger.read'),
('api_keys.read'), ('api_keys.manage'), ('webhooks.read'),
('webhooks.manage'), ('audit.read'), ('merchant.manage');

CREATE TABLE merchant_roles (
    merchant_id UUID NOT NULL REFERENCES merchants(id),
    id UUID NOT NULL DEFAULT gen_random_uuid(),
    name VARCHAR(80) NOT NULL,
    system_role BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (merchant_id, id),
    UNIQUE (merchant_id, name)
);

CREATE TABLE merchant_role_permissions (
    merchant_id UUID NOT NULL,
    role_id UUID NOT NULL,
    permission_code VARCHAR(80) NOT NULL REFERENCES permissions(code),
    PRIMARY KEY (merchant_id, role_id, permission_code),
    FOREIGN KEY (merchant_id, role_id) REFERENCES merchant_roles(merchant_id, id)
);

CREATE TABLE merchant_membership_roles (
    merchant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role_id UUID NOT NULL,
    PRIMARY KEY (merchant_id, user_id, role_id),
    FOREIGN KEY (merchant_id, user_id) REFERENCES merchant_memberships(merchant_id, user_id),
    FOREIGN KEY (merchant_id, role_id) REFERENCES merchant_roles(merchant_id, id)
);

INSERT INTO merchant_roles (merchant_id, name, system_role)
SELECT m.id, r.name, TRUE FROM merchants m
CROSS JOIN (VALUES ('OWNER'), ('ADMIN'), ('DEVELOPER'), ('FINANCE'), ('VIEWER')) r(name);

INSERT INTO merchant_role_permissions (merchant_id, role_id, permission_code)
SELECT r.merchant_id, r.id, p.code
FROM merchant_roles r CROSS JOIN permissions p
WHERE r.name = 'OWNER'
   OR (r.name = 'ADMIN' AND p.code <> 'merchant.manage')
   OR (r.name = 'DEVELOPER' AND p.code IN ('payments.read','payments.create','api_keys.read','api_keys.manage','webhooks.read','webhooks.manage'))
   OR (r.name = 'FINANCE' AND p.code IN ('payments.read','payments.create','ledger.read'))
   OR (r.name = 'VIEWER' AND p.code = 'payments.read');

INSERT INTO merchant_membership_roles (merchant_id, user_id, role_id)
SELECT m.id, m.user_id, r.id
FROM merchants m JOIN merchant_roles r ON r.merchant_id = m.id AND r.name = 'OWNER';
