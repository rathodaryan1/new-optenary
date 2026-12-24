-- ==============================================================================
-- OPTENARY SUPABASE SEED DATA (Mehta Dairy & Shree Enterprise + Aryan & Arjun)
-- Run in Supabase SQL Editor after schema.sql + migrations.
-- ==============================================================================

DELETE FROM public.team_members WHERE id IN ('tm-1', 'tm-2', 'tm-3', 'tm-4');

INSERT INTO public.team_members (id, name, email, role_title, department, active_tasks_count, avatar_url)
VALUES
    ('tm-aryan', 'Aryan', 'admin@optenary.in', 'Admin & Lead Architect', 'Administration & Engineering', 0, 'AR'),
    ('tm-arjun', 'Arjun', 'arjun@optenary.in', 'Engineering Staff', 'Engineering', 0, 'AJ')
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role_title = EXCLUDED.role_title,
    department = EXCLUDED.department,
    avatar_url = EXCLUDED.avatar_url;

INSERT INTO public.clients (id, name, company, email, phone, industry, website, status, total_value, active_projects_count)
VALUES
    ('c-mehta-dairy', 'Mehta Dairy', 'Mehta Dairy', 'mehtadairy@optenary.in', '', 'Dairy & FMCG Commerce', 'https://mehtadairy.in', 'active', '₹0', 1),
    ('c-shree-enterprise', 'Shree Enterprise', 'Shree Enterprise', 'shreeenterprise@optenary.in', '', 'Industrial & Enterprise', '', 'active', '₹0', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (
    id, client_id, client_name, company_name, title, service, description,
    status, progress, target_delivery_date, live_url, team_members
)
VALUES
    (
        'proj-mehta-dairy',
        'c-mehta-dairy',
        'Mehta Dairy',
        'Mehta Dairy',
        'Mehta Dairy — B2B & D2C Platform',
        'Custom E-Commerce & Web Platform',
        'Production storefront, product catalog, ordering workflow & maintenance operations.',
        'completed',
        100,
        'Active Maintenance',
        'https://mehtadairy.in',
        '[{"id":"tm-aryan","name":"Aryan","role":"Admin & Lead Architect"},{"id":"tm-arjun","name":"Arjun","role":"Engineering Staff"}]'::jsonb
    ),
    (
        'proj-shree-enterprise',
        'c-shree-enterprise',
        'Shree Enterprise',
        'Shree Enterprise',
        'Shree Enterprise — Digital Web Platform',
        'Web Development',
        'Enterprise showcase, product catalog & active technical maintenance.',
        'completed',
        100,
        'Active Maintenance',
        '',
        '[{"id":"tm-aryan","name":"Aryan","role":"Admin & Lead Architect"},{"id":"tm-arjun","name":"Arjun","role":"Engineering Staff"}]'::jsonb
    )
ON CONFLICT (id) DO UPDATE SET
    team_members = EXCLUDED.team_members;

INSERT INTO public.milestones (id, project_id, name, status, progress, order_index)
VALUES
    ('m-md-1', 'proj-mehta-dairy', 'Storefront Architecture & Product Catalog', 'completed', 100, 1),
    ('m-md-2', 'proj-mehta-dairy', 'Checkout & Production Deployment', 'completed', 100, 2),
    ('m-se-1', 'proj-shree-enterprise', 'Enterprise UI Design & Architecture', 'completed', 100, 1),
    ('m-se-2', 'proj-shree-enterprise', 'Launch & Maintenance Handover', 'completed', 100, 2)
ON CONFLICT (id) DO NOTHING;
