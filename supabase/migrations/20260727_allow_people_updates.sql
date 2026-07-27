-- The portal upserts the complete people list when saving responsibilities.
-- Existing names therefore require UPDATE permission in addition to INSERT.
create policy "public can update existing people v2"
on public.people
for update
using (true)
with check (true);
