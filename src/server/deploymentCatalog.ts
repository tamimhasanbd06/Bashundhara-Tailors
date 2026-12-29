/**
 * Statically bundled, immutable public catalog & configuration snapshots.
 * Imported from database/deployment/ (server-only, NEVER inside public/).
 *
 * Guarantees zero runtime filesystem reads/writes on Vercel serverless functions
 * for approved Readymade and Custom Tailoring catalog tables.
 */
import rmCategories from '../../database/deployment/rm_categories.json';
import rmColors from '../../database/deployment/rm_colors.json';
import rmSizes from '../../database/deployment/rm_sizes.json';
import rmProducts from '../../database/deployment/rm_products.json';
import rmImages from '../../database/deployment/rm_images.json';
import rmVariants from '../../database/deployment/rm_variants.json';
import ctCountries from '../../database/deployment/ct_fabric_countries.json';
import ctFabrics from '../../database/deployment/ct_fabrics.json';
import ctFabricVariants from '../../database/deployment/ct_fabric_variants.json';
import ctGarmentTypes from '../../database/deployment/ct_garment_types.json';
import ctFabricGarmentCompat from '../../database/deployment/ct_fabric_garment_compat.json';
import ctDesignOptions from '../../database/deployment/ct_design_options.json';
import ctDesignValues from '../../database/deployment/ct_design_values.json';
import ctDesignCompatRules from '../../database/deployment/ct_design_compat_rules.json';
import ctMeasurementTemplates from '../../database/deployment/ct_measurement_templates.json';
import ctConsumptionRules from '../../database/deployment/ct_consumption_rules.json';
import ctTailoringCharges from '../../database/deployment/ct_tailoring_charges.json';
import ctSettings from '../../database/deployment/ct_settings.json';
import type {
  CtConsumptionRule,
  CtDesignCompatRule,
  CtDesignOption,
  CtDesignValue,
  CtFabric,
  CtFabricCountry,
  CtFabricGarmentCompat,
  CtFabricVariant,
  CtGarmentType,
  CtMeasurementTemplate,
  CtSettings,
  CtTailoringCharge,
  RmCategory,
  RmColor,
  RmImage,
  RmProduct,
  RmSize,
  RmVariant,
} from '../domain/commerce';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export const getDeploymentRmCategories = () => clone(rmCategories as RmCategory[]);
export const getDeploymentRmColors = () => clone(rmColors as RmColor[]);
export const getDeploymentRmSizes = () => clone(rmSizes as RmSize[]);
export const getDeploymentRmProducts = () => clone(rmProducts as RmProduct[]);
export const getDeploymentRmImages = () => clone(rmImages as RmImage[]);
export const getDeploymentRmVariants = () => clone(rmVariants as RmVariant[]);

export const getDeploymentCtCountries = () => clone(ctCountries as CtFabricCountry[]);
export const getDeploymentCtFabrics = () => clone(ctFabrics as CtFabric[]);
export const getDeploymentCtFabricVariants = () => clone(ctFabricVariants as CtFabricVariant[]);
export const getDeploymentCtGarmentTypes = () => clone(ctGarmentTypes as CtGarmentType[]);
export const getDeploymentCtFabricGarmentCompat = () =>
  clone(ctFabricGarmentCompat as CtFabricGarmentCompat[]);
export const getDeploymentCtDesignOptions = () => clone(ctDesignOptions as CtDesignOption[]);
export const getDeploymentCtDesignValues = () => clone(ctDesignValues as CtDesignValue[]);
export const getDeploymentCtDesignCompatRules = () =>
  clone(ctDesignCompatRules as CtDesignCompatRule[]);
export const getDeploymentCtMeasurementTemplates = () =>
  clone(ctMeasurementTemplates as CtMeasurementTemplate[]);
export const getDeploymentCtConsumptionRules = () =>
  clone(ctConsumptionRules as CtConsumptionRule[]);
export const getDeploymentCtTailoringCharges = () =>
  clone(ctTailoringCharges as CtTailoringCharge[]);
export const getDeploymentCtSettings = () => clone(ctSettings as CtSettings);
