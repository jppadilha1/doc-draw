# Drawing Documenter

Application where you upload a drawing/sketch and AI automatically generates the textual documentation in markdown.

---

## Initial flow

The original idea was full AWS, with IaC and CI/CD:

```
React (Vite) → EC2 + Nginx → API Gateway → Lambda → S3 + DynamoDB + Bedrock
```

With Terraform provisioning everything (VPC, subnets, IGW, security groups, IAM, S3, DynamoDB, Lambdas, API Gateway, EC2) and GitHub Actions deploying frontend and Lambdas separately.

## Simplified flow (V1 - Vercel hosting)

For the POC, I simplified the path while keeping Bedrock and S3:
<img width="1175" height="549" alt="image" src="https://github.com/user-attachments/assets/a3d6300c-6076-426b-a76c-5762b8246147" />


```
Next.js (Vercel, SSR) → Lambda Function URL → S3 (upload) → Bedrock (Claude Haiku 4.5)
                          ↑ CORS locked to Vercel domain
                          ↑ API key validated server-side
                          ↑ Role with least-privilege permissions
```

The Next.js API Route calls the Function URL with `x-api-key` in the header. The Lambda validates the key, saves the image to S3 and invokes Claude Haiku 4.5 via Bedrock with a fixed technical documentation prompt. Returns structured markdown.

---

## Applied security standards

- Isolated **root** account + IAM **admin** user for daily operation
- **MFA** active on both accounts
- **CORS** on the Function URL restricted to the Vercel domain
- Dedicated Lambda **IAM Role** with S3, Bedrock, and CloudWatch policies
- **Server-side credentials** (API key stays in the Next.js API Route, never reaches the client)
- **AWS Budgets** with alerts at 50%, 80%, 100%
- **Free Tier Usage Alerts** active
- **Cost Anomaly Detection** enabled

---

### AWS account, security and guardrails

**1.1 Create account on Free Plan**
`aws.amazon.com` → Create an AWS Account → Free Plan. $100 upfront + $100 upon completing guided activities. Credit card required only for validation — on the Free Plan, the account is closed if credits run out, without turning into a bill.

**1.2 Identity guardrails**
- MFA on the root account (Authy)
- IAM user `dev-admin` with `AdministratorAccess` and MFA
- Access Keys for `dev-admin` for CLI use

**1.3 Financial guardrails**
- AWS Budgets: $5 monthly budget with alerts at 85% and 100%
- Free Tier Usage Alerts: notifications when crossing 85% of any Always Free limit
- Cost Anomaly Detection: ML detecting unusual spikes

---

## Final V1 stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (Vercel) |
| Intermediate API | Next.js API Route (server-side) |
| Endpoint | AWS Lambda Function URL |
| Storage | Amazon S3 |
| AI | Amazon Bedrock (Claude Haiku 4.5 via cross-region inference profile) |
| Lambda auth | Custom API key in `x-api-key` header |
| Logs | CloudWatch |

---

## Next steps (full AWS in the future)

- Migrate frontend to S3 + CloudFront
- Replace Function URL with API Gateway with throttling and usage plan
- Add DynamoDB for historical gallery
- Cognito for multi-user authentication
- IaC with Terraform and CI/CD via GitHub Actions
