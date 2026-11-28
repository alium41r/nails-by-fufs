-- Apply updates to exact shipped text, preserving other content and merchant edits.
do $$
declare
  edit record;
  updated jsonb;
begin
  for edit in select * from (values
    ('site.announcement', 'Complimentary bespoke sizing kit included with your first order', 'Find your fit with our size guide'),
    ('site.newsletter', 'Private Studio Releases', 'Studio updates'),
    ('site.newsletter', 'Receive release updates for new collections and custom order openings.', 'Email us to hear when new sets are available.'),
    ('site.newsletter', 'Email to Subscribe', 'Ask for updates'),
    ('home.hero', 'Created by independent nail artist Fufs. Thoughtfully designed sets for easy wear and your own personal style.', 'Hand-painted press-on nails made in Lahore. Shop a design you love or request a custom set.'),
    ('home.hero', 'Shop Nails', 'Shop press-ons'),
    ('home.hero', 'Custom Orders', 'Request a custom set'),
    ('home.productPreview', 'Shop Preview', 'The shop'),
    ('home.productPreview', 'Selected Sets', 'Shop press-on nails'),
    ('home.productPreview', 'View All Nails', 'View all sets'),
    ('home.customFeature', 'Bespoke Requests', 'Custom orders'),
    ('home.customFeature', 'Made for your mood.', 'Have a design in mind?'),
    ('home.customFeature', 'Have a specific concept, colorway, or event in mind? Work directly with Fufs to create a set tailored to your preferences.', 'Share a photo, a colour or an idea. Fatima will help you turn it into a set.'),
    ('home.customFeature', 'Request Custom Set', 'Start a custom request'),
    ('home.newsletter', 'Release Announcements', 'New sets by email'),
    ('home.newsletter', 'Receive occasional updates when new sets or custom commission slots open.', 'Ask the studio to let you know when new sets or custom slots open.'),
    ('home.newsletter', 'Email to Join the Release List', 'Email the studio'),
    ('page.policy.privacy-policy', 'This policy covers this website only. It describes what the site actually does with your information, based on how the storefront and the custom order form are built today.', 'This policy explains how the studio handles information you share on this website.'),
    ('page.policy.privacy-policy', 'Bag and checkout: the contents of your bag are stored in your own browser so the bag survives a page reload. At checkout you can enter contact details (name, email, phone) and delivery details (country, street address, optional second address line, city, optional region, optional postal code, optional delivery notes) so an order can be prepared.', 'Your bag is saved in your browser. When you send an order request, the studio receives the selected sets, your name, email, phone and delivery address, and any delivery notes you provide.'),
    ('page.policy.privacy-policy', 'Direct contact: if you email or phone the studio using the details published on this site, the studio receives whatever you choose to send in that message so it can reply to you.', 'When you request an appointment, the studio receives your chosen service and dates, your name and phone, and any optional email, design details or notes. If you contact the studio directly, it receives the information you share.'),
    ('page.policy.privacy-policy', 'The contents of your bag and your theme preference never leave your device unless you submit a form.', 'Your theme preference stays in your browser. Bag contents are shared with the studio when you send an order request.'),
    ('page.policy.privacy-policy', 'The checkout step is not connected to the studio''s systems yet, so delivery details entered there are not sent to us and no order is completed through that page.', 'Order and appointment requests are stored in the studio''s Supabase project so staff can confirm and fulfil them.'),
    ('page.policy.terms', 'Online payment is not enabled on this site yet. The checkout page can collect your contact and delivery details, but it does not currently complete an order or send those details to the studio, and no payment is taken through the site.', 'Checkout sends your order request and delivery details to the studio. The studio contacts you to confirm availability, delivery and payment.'),
    ('page.policy.terms', 'Until checkout is enabled, the way to order is the custom order form, where Fatima confirms the shape, length, sizing and design details with you directly. Once an order is confirmed it cannot be cancelled — see the Returns & Refunds page for the returns and refund terms.', 'For an original design, use the custom order form. After confirmation, the Returns & Refunds policy applies.'),
    ('page.policy.terms', 'Catalogue prices are not published on the site yet and online payment is not enabled, so nothing is charged through the storefront. Until payment is live, pricing and payment are agreed directly with the studio when your order is confirmed.', 'Set prices are listed in Pakistani rupees when available. The studio quotes any unpriced set and confirms the full amount, including delivery, before payment. Payment is arranged directly with the studio.'),
    ('page.policy.terms', 'The nail designs, artwork, written content and branding on this site are the studio''s work. Reference images you send stay yours, and are used only to understand and produce your commission.', 'Photos labelled as style references illustrate a look. Reference images you send stay yours and are used to understand and produce your custom set.'),
    ('page.policy.terms', 'The site links to social platforms such as Instagram, TikTok and Pinterest. Those platforms are separate services with their own terms and privacy practices.', 'External links are governed by the terms and privacy practices of the services they open.')
  ) as changes(content_key, previous_text, revised_text)
  loop
    update public.site_content
    set value = replace(
      value::text,
      to_jsonb(edit.previous_text)::text,
      to_jsonb(edit.revised_text)::text
    )::jsonb
    where key = edit.content_key
      and strpos(value::text, to_jsonb(edit.previous_text)::text) > 0
    returning value into updated;

    if found and edit.content_key like 'page.policy.%' and updated->>'lastUpdated' = '4 October 2026' then
      update public.site_content
      set value = jsonb_set(value, '{lastUpdated}', '"28 November 2026"')
      where key = edit.content_key;
    end if;
  end loop;
end $$;
