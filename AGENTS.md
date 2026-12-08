# COMIC VAULT

<!-- BEGIN AWS Agent Toolkit rules -->

## AWS project

Follow the [official guidance for the new AWS experience](https://github.com/aws/agent-toolkit-for-aws/blob/main/rules/aws-starter-rules.md) within the scope authorized for COMIC VAULT.

- Use temporary credentials from the `comic-vault` profile. Verify the project identity before infrastructure work.
- Use `us-east-2` for regional resources in this project. The AWS MCP endpoint is in `us-east-1`. CloudFront is global. Do not use Lambda@Edge, cross-region replication, or multi-region provisioning.
- Consult the relevant AWS documentation or Toolkit skill before planning changes. Prefer the AWS MCP documentation and skills tools when available.
- Keep inventory and permission checks read-only until the Project Owner approves the exact change. Do not alter AWS-managed controls, spending limits, or the project plan to work around a denial.
- Review project plan, credits, and spend limits in AWS Settings. Check the selected Region and supported features before proposing resources.

<!-- END AWS Agent Toolkit rules -->
