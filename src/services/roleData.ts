import adminJson from '../data/admin.json';
import employeeJson from '../data/employee.json';
import customerJson from '../data/customer.json';
import catalogGarmentOptionsJson from '../data/catalog-garment-options.json';
import { UserRole } from '../domain/types';

export interface CatalogGarmentOption {
  id: string;
  name: string;
  category: string;
  fabricHint: string;
}

export interface AdminBranchTarget {
  id: string;
  nameBn: string;
  targetMonthlyOrders: number;
  activeStaffCount: number;
  statusBn: string;
}

export interface AdminReportPreset {
  id: string;
  titleBn: string;
  descriptionBn: string;
}

export interface AdminAuditHighlight {
  id: string;
  timestampBn: string;
  actorBn: string;
  actionBn: string;
}

export interface AdminDataset {
  schemaVersion: number;
  isDemoOnly: boolean;
  noticeBn: string;
  adminProfile: {
    id: string;
    displayNameBn: string;
    titleBn: string;
    email: string;
    mobile: string;
    mobileMasked: string;
    branchBn: string;
    branchScope?: string;
    role: UserRole;
    demoPin?: string;
    redirectPath?: string;
    permissions: readonly string[];
  };
  shopSettings: {
    brandNameBn: string;
    taglineBn: string;
    currency: string;
    measurementPolicyBn: string;
    defaultAdvancePercent: number;
    lowStockAlertThresholdYards: number;
    printHeaderBn: string;
    printFooterBn: string;
    branches: readonly AdminBranchTarget[];
  };
  dashboardMetrics: {
    monthlyTargetRevenueMinor: number;
    onTimeDeliveryRatePercent: number;
    repeatCustomerRatePercent: number;
    qualityPassRatePercent: number;
  };
  reportPresets: readonly AdminReportPreset[];
  auditHighlights: readonly AdminAuditHighlight[];
}

export interface EmployeeProfileRecord {
  id: string;
  email: string;
  mobile: string;
  mobileMasked: string;
  nameBn: string;
  designationBn: string;
  role: UserRole;
  demoPin?: string;
  redirectPath?: string;
  branchBn: string;
  shiftBn: string;
  statusBn: string;
  specialtyBn: string;
  weeklyCapacityPieces: number;
  completedThisWeek: number;
  pendingTasksCount: number;
  permissions: readonly string[];
  assignedOrderIds: readonly string[];
  dailyChecklistBn: readonly string[];
}

export interface CustomerDirectoryRecord {
  id: string;
  nameBn: string;
  email: string;
  altEmail?: string;
  mobile: string;
  mobileMasked: string;
  memberSinceBn: string;
  preferredBranchBn: string;
  tierBn: string;
  wearerCount: number;
  orderIds: readonly string[];
  totalOrders: number;
  totalSpentMinor: number;
  totalPaidMinor: number;
  totalDueMinor: number;
  primaryAddressBn: string;
  lastMeasurementStatusBn: string;
  measurementMethod?: 'shop_visit' | 'online_self';
  demoPin?: string;
  redirectPath?: string;
  notesBn: string;
}

export function getAdminDataset(): AdminDataset {
  return adminJson as unknown as AdminDataset;
}

export function getEmployeeDirectory(): readonly EmployeeProfileRecord[] {
  return (employeeJson.employees ?? []) as unknown as readonly EmployeeProfileRecord[];
}

export function findEmployeeByRole(role: UserRole): EmployeeProfileRecord | undefined {
  const list = getEmployeeDirectory();
  return list.find((e) => e.role === role) ?? list[0];
}

export function getCustomerDirectory(): readonly CustomerDirectoryRecord[] {
  return (customerJson.customers ?? []) as unknown as readonly CustomerDirectoryRecord[];
}

export function getCatalogGarmentOptions(): readonly CatalogGarmentOption[] {
  return catalogGarmentOptionsJson as readonly CatalogGarmentOption[];
}

export function isAdminRole(role: UserRole): boolean {
  return role === 'owner' || role === 'manager';
}

export function isStaffRole(role: UserRole): boolean {
  return role !== 'guest' && role !== 'customer';
}
