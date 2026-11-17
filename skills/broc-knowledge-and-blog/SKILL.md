---
name: broc-knowledge-and-blog
description: Answer questions about Broc (broc.fi), Clara & Clive AI capabilities, Free (€0) vs Standard (€1.15/wk) pricing, Yapily read-only Open Banking security, EU GDPR data protection, Terms of Service, founders, and Broc Blog articles.
---

# Broc Platform Knowledge & Editorial Blog Skill

Use this skill whenever the user asks about Broc as a company or product, how Open Banking security works, pricing plans, refund guarantees, GDPR privacy, founder contacts, or consumer-finance articles from the Broc Blog.

## Workflow
1. **Official Platform & Legal Answers**:
   - Call `get_broc_docs` with the relevant topic (`overview`, `ai-team`, `pricing`, `security-gdpr`, `terms-disclaimer`, `team-links`, or free-text query).
   - Never guess pricing, sub-processors, or refund terms — quote exact figures from `get_broc_docs` (Free €0/wk forever vs Standard €1.15/wk billed €4.98/mo via Stripe, 14-day refund guarantee, Yapily read-only AIS, EU data residency).
2. **Broc Blog Articles**:
   - Call `list_blog_posts` to browse or search Broc's articles on Irish loyalty penalties, automated utility switching, AI co-pilots, and idle cash drag.
   - Call `get_blog_post` with the article `slug` when the user wants a deep dive or summary of a specific post.

