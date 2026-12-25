import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { IdentityService } from "../identity/services/identity.service.js";
import { ONBOARDING_STEPS } from "../identity/identity.constants.js";
import type { UpdateOnboardingDto } from "./dto/index.js";
import { OnboardingRepository, type OnboardingProgressRow } from "./onboarding.repository.js";

@Injectable()
export class OnboardingService {
  constructor(
    private readonly repo: OnboardingRepository,
    private readonly identity: IdentityService,
  ) {}

  async get(userId: string): Promise<ReturnType<OnboardingService["publicProgress"]>> {
    await this.identity.assertActiveCustomer(userId);
    const progress = await this.repo.findByUserId(userId);
    if (!progress) throw new ConflictException("Onboarding record is missing");
    return this.publicProgress(progress);
  }

  async update(userId: string, dto: UpdateOnboardingDto) {
    await this.identity.assertActiveCustomer(userId);
    const updated = await this.repo.updateProgress(userId, dto.expectedConcurrencyToken, (current) => {
      if (current.status === "completed") {
        throw new ConflictException("Completed onboarding cannot be changed");
      }

      const currentIndex = ONBOARDING_STEPS.indexOf(current.current_step as (typeof ONBOARDING_STEPS)[number]);
      const nextStep = dto.currentStep ?? current.current_step;
      const nextIndex = ONBOARDING_STEPS.indexOf(nextStep as (typeof ONBOARDING_STEPS)[number]);
      if (nextIndex < 0 || nextStep === "complete" || nextIndex > currentIndex + 1) {
        throw new BadRequestException("Onboarding can advance only one persisted step at a time");
      }
      if (!dto.expectedConcurrencyToken && nextIndex < currentIndex) {
        throw new ConflictException("Reload onboarding before navigating backward");
      }

      const responses = { ...current.responses } as Record<string, string | number>;
      const answerFields: Array<[keyof UpdateOnboardingDto, string]> = [
        ["workloadType", "workload"],
        ["durationDays", "duration_days"],
        ["billingCycle", "billing_cycle"],
        ["technicalLevel", "technical_level"],
        ["preferredCurrency", "preferred_currency"],
      ];
      for (const [dtoField, responseKey] of answerFields) {
        const value = dto[dtoField];
        if (value === undefined) continue;
        if (!dto.expectedConcurrencyToken && responses[responseKey] !== undefined && responses[responseKey] !== value) {
          throw new ConflictException("Reload onboarding before changing a saved answer");
        }
        responses[responseKey] = value as string | number;
      }

      return {
        currentStep: nextStep,
        status: dto.skip ? "skipped" : "in_progress",
        responses,
      };
    });
    return this.publicProgress(updated);
  }

  async complete(userId: string) {
    await this.identity.assertActiveCustomer(userId);
    const result = await this.repo.complete(userId);
    if (result.incomplete || !result.progress) {
      throw new BadRequestException("Complete workload, duration, billing cycle and technical level first");
    }
    return this.publicProgress(result.progress);
  }

  private publicProgress(progress: OnboardingProgressRow) {
    return {
      currentStep: progress.current_step,
      status: progress.status,
      responses: progress.responses,
      completedAt: progress.completed_at,
      updatedAt: progress.updated_at,
      concurrencyToken: progress.concurrency_token,
    };
  }
}
