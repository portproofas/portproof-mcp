#!/usr/bin/env node

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { randomUUID } from "node:crypto";

import { isValid as isValidUlid, monotonicFactory, ulid as plainUlid } from "ulid";
var ID_PREFIXES = [
  "org",
  "usr",
  "prj",
  "key",
  "site",
  "host",
  "car",
  "sim",
  "dev",
  "prt",
  "sub",
  "rot",
  "rcp",
  "evt",
  "whk",
  "inc",
  "inv",
  "cmd",
  "cus",
  "ses",
  "etk",
  "sup",
  "prod",
  "fx",
  "cart",
  "ci",
  "ord",
  "oi",
  "pay",
  "wal",
  "pool",
  "cpn",
  "aff",
  "bt",
  "aud",
  "upp",
  "led",
  "wl",
  "opc",
  "opm",
  "opt",
  "opx",
  "dga",
  "dgo",
  "dgm",
  "dgq",
  "rfr",
  "jev",
  "crn",
  "cfo",
  "pfv",
  "pca",
  "prn",
  "ptg",
  "pdr",
  "prl",
  "psn",
  "pou",
  "phl",
  "bvr",
  "bvf",
  "prv",
  "pvd",
  "pga",
  "plc",
  "pdu",
  "tkt",
  "tkm",
  "tka",
  "scd",
  "rnc"
];
var ULID_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;
var prefixSet = /* @__PURE__ */ new Set(ID_PREFIXES);
function isId(value, prefix) {
  if (typeof value !== "string")
    return false;
  const idx = value.indexOf("_");
  if (idx <= 0)
    return false;
  const p = value.slice(0, idx);
  const body = value.slice(idx + 1);
  if (prefix !== void 0 ? p !== prefix : !prefixSet.has(p))
    return false;
  return ULID_RE.test(body) && isValidUlid(body);
}

var SKUS = ["lt-4g", "pl-4g", "uk-4g", "es-4g", "de-4g", "nl-4g", "us-4g", "trial-24h"];
var GIB = 1024 ** 3;
var DEFAULT_DAILY_CAP_BYTES = 20 * GIB;
var MAX_ALLOWLIST_CIDRS = 10;
var ROTATION_INTERVAL_MIN_S = 60;
var ROTATION_INTERVAL_MAX_S = 86400;
var TELEMETRY_HOURS_MIN = 72;
var EXCLUSIVITY = "modem+sim+credentials";
var SCOPES = ["ports:read", "ports:write", "billing:read", "webhooks:write", "kyb:write", "digital:read", "digital:write", "support:read", "support:write"];
var RECEIPT_ALG = "Ed25519";
var WELL_KNOWN_KEYS_PATH = "/.well-known/portproof-keys.json";
var TOPUP_MIN_CENTS = 300;
var TOPUP_MAX_CENTS = 5e5;
var PRODUCT_KINDS = ["port", "bandwidth", "topup", "sms", "esim"];
var PRODUCT_TERMS = ["monthly", "weekly", "daily", "gb", "none"];
var CUSTOMER_SUPPLY_KINDS = ["owned", "generic_pool", "mock"];
var EVIDENCE_LEVELS = ["signed", "observed"];
var PORT_NETWORKS = ["own", "partner"];
var PAYMENT_METHODS = ["stripe", "coingate", "nowpayments", "wallet", "bank_transfer", "mock"];
var MACHINE_PAYMENT_METHODS = ["x402", "stripe_mpp"];
var PAYMENT_PROVIDERS = ["stripe", "coingate", "nowpayments", "bank_transfer", "mock", "wallet", ...MACHINE_PAYMENT_METHODS];
var ORDER_STATUSES = [
  "draft",
  "awaiting_payment",
  "awaiting_kyb",
  "paid",
  "provisioning",
  "fulfilled",
  "partially_fulfilled",
  "failed_refunded",
  "cancelled",
  "refunded"
];
var LEDGER_TYPES = [
  "charge",
  "credit_sla",
  "credit_support",
  "refund",
  "payout",
  "topup",
  "order_debit",
  "affiliate_credit",
  "adjustment"
];
var TRAFFIC_MOBILE_COUNTRIES = ["US", "GB", "FR", "NL", "PL", "GE"];
var TRAFFIC_PROTOCOLS = ["http", "socks5"];
var OPS_PRINCIPALS = ["admin-key", "claude", "codex"];
var OPS_ACTORS = [...OPS_PRINCIPALS, "system"];

import { z } from "zod";
var IsoDateTime = /* @__PURE__ */ z.string().datetime({ offset: true });
var CountryCode = /* @__PURE__ */ z.string().regex(/^[A-Z]{2}$/, "ISO-3166 alpha-2");
var MccMnc = /* @__PURE__ */ z.string().regex(/^\d{5,6}$/, "MCC+MNC");
var Cents = /* @__PURE__ */ z.number().int().min(0);
var SignedCents = /* @__PURE__ */ z.number().int();
var Currency = /* @__PURE__ */ z.enum(["EUR", "USD"]);
var Cidr = /* @__PURE__ */ z.string().regex(/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$|^[0-9a-fA-F:]+(\/\d{1,3})?$/, "IPv4/IPv6 CIDR");
function idSchema(prefix) {
  return z.string().refine((v) => isId(v, prefix), { message: prefix ? `expected ${prefix}_<ULID>` : `expected <prefix>_<ULID>` });
}
var Operator = /* @__PURE__ */ z.enum(["owned", "partner"]);
var Evidence = /* @__PURE__ */ z.enum(EVIDENCE_LEVELS);
var IpStack = /* @__PURE__ */ z.enum(["v4", "v6_464xlat", "dual"]);
var ContractType = /* @__PURE__ */ z.enum(["prepaid", "business", "m2m"]);
var PortState = /* @__PURE__ */ z.enum([
  "provisioning",
  "available",
  "reserved",
  "sold",
  "leased",
  "migrating",
  "quarantined",
  "retired"
]);
var Term = /* @__PURE__ */ z.enum(["monthly", "weekly", "daily"]);
var PricingTerm = /* @__PURE__ */ z.enum(["monthly", "weekly", "daily", "hourly"]);
var SubscriptionState = /* @__PURE__ */ z.enum(["active", "grace", "suspended", "ended"]);
var RequestedBy = /* @__PURE__ */ z.enum(["manual", "api", "token", "schedule", "health", "migration"]);
var RotationReason = /* @__PURE__ */ z.enum(["ok", "carrier_sticky", "attach_timeout", "driver_error", "cooldown"]);
var SiteStatus = /* @__PURE__ */ z.enum(["provisioning", "live", "degraded", "offline"]);
var ScopeSchema = /* @__PURE__ */ z.enum(SCOPES);
var SkuSchema = /* @__PURE__ */ z.enum(SKUS);
var ProductSku = /* @__PURE__ */ z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/, "lower-case slug");
var PortNetwork = /* @__PURE__ */ z.enum(PORT_NETWORKS);
var IncidentScope = /* @__PURE__ */ z.enum(["port", "site", "carrier", "platform"]);
var PlatformStatus = /* @__PURE__ */ z.enum(["ok", "degraded", "outage"]);
function paginated(item) {
  return z.object({ data: z.array(item), next_cursor: z.string().nullable() });
}

import { z as z2 } from "zod";
var ModemIpFamily = /* @__PURE__ */ z2.enum(["ipv4", "ipv6", "hostname", "unknown"]);
var count = /* @__PURE__ */ z2.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable();
var ModemStockFacts = /* @__PURE__ */ z2.object({
  stock: count,
  ipv4: count,
  ipv6: count,
  native_ipv6: /* @__PURE__ */ z2.boolean().nullable(),
  openvpn: count,
  os_profile: count
});
var ModemStockFeatures = /* @__PURE__ */ ModemStockFacts.extend({ reported_at: /* @__PURE__ */ z2.string().datetime() });
var ModemDeviceFacts = /* @__PURE__ */ z2.object({
  http_host: ModemIpFamily,
  socks5_host: ModemIpFamily,
  egress: /* @__PURE__ */ z2.enum(["ipv4", "ipv6", "unknown"]),
  native_ipv6: /* @__PURE__ */ z2.boolean().nullable(),
  openvpn: /* @__PURE__ */ z2.boolean().nullable(),
  os_profile: /* @__PURE__ */ z2.boolean().nullable()
});
var ModemDeviceFeatures = /* @__PURE__ */ ModemDeviceFacts.extend({ reported_at: /* @__PURE__ */ z2.string().datetime() });
var PortFeatureLevel = /* @__PURE__ */ z2.enum(["none", "some", "all"]);
var level = /* @__PURE__ */ PortFeatureLevel.nullable();
var PortFeatureLevels = /* @__PURE__ */ z2.object({
  ipv4: level,
  ipv6: level,
  openvpn: level,
  os_profile: level
}).describe("Per feature: none, some or all of the free ports have it; null when not reported. The exact counts are not published.");
var PortStockLevels = /* @__PURE__ */ PortFeatureLevels.extend({ native_ipv6: /* @__PURE__ */ z2.boolean().nullable(), reported_at: /* @__PURE__ */ z2.string().datetime() }).describe("Features of the plan's free ports: none, some or all of them have each one (null when not reported), and when the network last reported it. The exact counts are not published.");

import { z as z8 } from "zod";

var ORDER_NUMBER_RE = /^PP-\d{4}-\d{6,}$/;

var RENEWS_BY = ["card", "wallet", "none"];

import { z as z7 } from "zod";

import { z as z6 } from "zod";

import { z as z3 } from "zod";
var Pct = /* @__PURE__ */ z3.number().min(0).max(100);
var PassportCarrier = /* @__PURE__ */ z3.object({
  name: /* @__PURE__ */ z3.string().min(1),
  mcc_mnc: MccMnc,
  asn: /* @__PURE__ */ z3.string().nullable(),
  gateway_region: /* @__PURE__ */ z3.string().nullable(),
  ip_stack: /* @__PURE__ */ IpStack.or(/* @__PURE__ */ z3.literal("unknown"))
});
var PassportEgress = /* @__PURE__ */ z3.object({
  v4: /* @__PURE__ */ z3.string().nullable(),
  v6_prefix: /* @__PURE__ */ z3.string().nullable(),
  v4_is_nat64: /* @__PURE__ */ z3.boolean(),
  ip_since: IsoDateTime
});
var GeoSource = /* @__PURE__ */ z3.object({
  provider: /* @__PURE__ */ z3.string().min(1),
  country: /* @__PURE__ */ z3.string().nullable(),
  region: /* @__PURE__ */ z3.string().nullable(),
  city: /* @__PURE__ */ z3.string().nullable()
});
var PassportGeo = /* @__PURE__ */ z3.object({
  country: /* @__PURE__ */ z3.string().nullable(),
  region: /* @__PURE__ */ z3.string().nullable(),
  city: /* @__PURE__ */ z3.string().nullable(),
  sources: /* @__PURE__ */ z3.array(GeoSource)
});
var PassportReputation = /* @__PURE__ */ z3.object({
  flagged: /* @__PURE__ */ z3.boolean(),
  hosting: /* @__PURE__ */ z3.boolean(),
  providers: /* @__PURE__ */ z3.array(/* @__PURE__ */ z3.string()),
  scored_at: /* @__PURE__ */ IsoDateTime.nullable()
});
var PassportRotation = /* @__PURE__ */ z3.object({
  interval_s: /* @__PURE__ */ z3.number().int().min(0),
  sticky_until: /* @__PURE__ */ IsoDateTime.nullable(),
  last_rotation_at: /* @__PURE__ */ IsoDateTime.nullable(),
  last_30d: /* @__PURE__ */ z3.object({
    count: /* @__PURE__ */ z3.number().int().min(0),
    first_attempt_success_pct: /* @__PURE__ */ Pct.nullable(),
    p50_ms: /* @__PURE__ */ z3.number().min(0).nullable()
  })
});
var Passport = /* @__PURE__ */ z3.object({
  port_id: /* @__PURE__ */ idSchema("prt"),
  generated_at: IsoDateTime,
  site_code: /* @__PURE__ */ z3.string().min(1),
  country: CountryCode,
  operator: Operator,
  evidence: /* @__PURE__ */ z3.enum(["signed", "observed"]).optional(),
  network: /* @__PURE__ */ PortNetwork.optional(),
  carrier: PassportCarrier,
  sim_contract_class: ContractType,
  egress: PassportEgress,
  geo: PassportGeo,
  reputation: PassportReputation,
  rotation: PassportRotation,
  uptime: /* @__PURE__ */ z3.object({
    d30_pct: /* @__PURE__ */ Pct.nullable(),
    d90_pct: /* @__PURE__ */ Pct.nullable(),
    probes_30d: /* @__PURE__ */ z3.number().int().min(0)
  }),
  throughput: /* @__PURE__ */ z3.object({
    last_sample_mbps: /* @__PURE__ */ z3.number().min(0).nullable(),
    p50_7d_mbps: /* @__PURE__ */ z3.number().min(0).nullable()
  }),
  usage: /* @__PURE__ */ z3.object({ bytes_today: /* @__PURE__ */ z3.number().int().min(0), cap_bytes: /* @__PURE__ */ z3.number().int().min(0) }),
  sessions: /* @__PURE__ */ z3.object({ concurrent_now: /* @__PURE__ */ z3.number().int().min(0), peak_24h: /* @__PURE__ */ z3.number().int().min(0) }),
  ip_shared_with_own_ports: /* @__PURE__ */ z3.number().int().min(0),
  exclusivity: /* @__PURE__ */ z3.literal(EXCLUSIVITY),
  receipts_url: /* @__PURE__ */ z3.string().url()
});

import { z as z4 } from "zod";
var DigitalKind = /* @__PURE__ */ z4.enum(["esim_plan", "sms_activation", "sms_rental", "sms_dedicated"]);
var DigitalDetails = /* @__PURE__ */ z4.object({
  kind: DigitalKind,
  countries: /* @__PURE__ */ z4.array(CountryCode).default([]),
  region: /* @__PURE__ */ z4.string().nullable().optional(),
  data_limit_gb: /* @__PURE__ */ z4.number().nonnegative().nullable().optional(),
  data_unlimited: /* @__PURE__ */ z4.boolean().optional(),
  validity_days: /* @__PURE__ */ z4.number().int().positive().nullable().optional(),
  activation_policy: /* @__PURE__ */ z4.string().nullable().optional(),
  network_type: /* @__PURE__ */ z4.string().nullable().optional(),
  speed: /* @__PURE__ */ z4.string().nullable().optional(),
  speed_note: /* @__PURE__ */ z4.string().nullable().optional(),
  routing_location: /* @__PURE__ */ z4.string().nullable().optional(),
  has_5g: /* @__PURE__ */ z4.boolean().optional(),
  has_hotspot: /* @__PURE__ */ z4.boolean().optional(),
  has_calls: /* @__PURE__ */ z4.boolean().optional(),
  has_sms: /* @__PURE__ */ z4.boolean().optional(),
  supports_topup: /* @__PURE__ */ z4.boolean().optional(),
  call_minutes: /* @__PURE__ */ z4.number().int().nonnegative().nullable().optional(),
  phone_number_prefix: /* @__PURE__ */ z4.string().nullable().optional(),
  calls_unlimited: /* @__PURE__ */ z4.boolean().optional(),
  voice_note: /* @__PURE__ */ z4.string().nullable().optional(),
  premium: /* @__PURE__ */ z4.object({ plan: /* @__PURE__ */ z4.enum(["data", "calls_data"]), months: /* @__PURE__ */ z4.number().int().positive(), numbers_included: /* @__PURE__ */ z4.number().int().positive(), number_country: CountryCode }).optional(),
  service_name: /* @__PURE__ */ z4.string().nullable().optional(),
  duration_days: /* @__PURE__ */ z4.number().int().positive().nullable().optional(),
  billing_period: /* @__PURE__ */ z4.literal("monthly").nullable().optional()
});

import { z as z5 } from "zod";
var PortOrderExpect = /* @__PURE__ */ z5.object({
  openvpn: /* @__PURE__ */ z5.literal(true).optional(),
  ip: /* @__PURE__ */ z5.enum(["ipv4", "ipv6"]).optional()
}).strict();
var PortOrderSnapshotOptions = /* @__PURE__ */ z5.object({
  region_name: /* @__PURE__ */ z5.string().min(1).max(80).optional(),
  require_p0f: /* @__PURE__ */ z5.boolean().optional(),
  expect: /* @__PURE__ */ PortOrderExpect.optional()
});

var ProductKind = /* @__PURE__ */ z6.enum(PRODUCT_KINDS);
var ProductTerm = /* @__PURE__ */ z6.enum(PRODUCT_TERMS);
var CustomerSupplyKind = /* @__PURE__ */ z6.enum(CUSTOMER_SUPPLY_KINDS);
var SupplyHealth = /* @__PURE__ */ z6.enum(["ok", "degraded", "down", "unknown"]);
var OrderStatus = /* @__PURE__ */ z6.enum(ORDER_STATUSES);
var OrderItemStatus = /* @__PURE__ */ z6.enum(["pending", "provisioning", "fulfilled", "failed", "refunded", "held"]);
var PaymentMethod = /* @__PURE__ */ z6.enum(PAYMENT_METHODS);
var PaymentProvider = /* @__PURE__ */ z6.enum(PAYMENT_PROVIDERS);
var PaymentStatus = /* @__PURE__ */ z6.enum(["pending", "succeeded", "failed", "refunded", "expired"]);
var CustomerStatus = /* @__PURE__ */ z6.enum(["active", "suspended", "closed"]);
var LedgerEntryType = /* @__PURE__ */ z6.enum(LEDGER_TYPES);
var PriceTier = /* @__PURE__ */ z6.object({ min_qty: /* @__PURE__ */ z6.number().int().min(1).max(1e5), unit_cents: Cents });
var SkuSnapshot = /* @__PURE__ */ z6.object({
  sku: ProductSku,
  kind: ProductKind,
  title: /* @__PURE__ */ z6.string().min(1),
  country: /* @__PURE__ */ CountryCode.nullable(),
  carrier_hint: /* @__PURE__ */ z6.string().nullable(),
  term: ProductTerm,
  sell_cents: Cents,
  currency: Currency,
  evidence: Evidence,
  operator_label: /* @__PURE__ */ z6.string().min(1),
  supply_kind: CustomerSupplyKind,
  gb_per_unit: /* @__PURE__ */ z6.number().finite().positive().optional(),
  digital_details: /* @__PURE__ */ DigitalDetails.nullable().optional(),
  modem_features: /* @__PURE__ */ ModemStockFeatures.nullable().optional().describe("Null in customer answers: the exact device counts are not published; read `port_features`."),
  port_features: /* @__PURE__ */ PortStockLevels.nullable().optional(),
  options: /* @__PURE__ */ PortOrderSnapshotOptions.optional()
});

var ProxyCredentialDto = /* @__PURE__ */ z7.object({
  host: /* @__PURE__ */ z7.string().min(1),
  port: /* @__PURE__ */ z7.number().int().min(1).max(65535),
  username: /* @__PURE__ */ z7.string().min(1),
  password: /* @__PURE__ */ z7.string().min(1)
});
var PortCapabilitiesDto = /* @__PURE__ */ z7.object({
  replace: /* @__PURE__ */ z7.boolean(),
  cancel: /* @__PURE__ */ z7.boolean(),
  allowlist: /* @__PURE__ */ z7.boolean(),
  auto_swap: /* @__PURE__ */ z7.boolean(),
  rotation_interval: /* @__PURE__ */ z7.boolean(),
  password_change: /* @__PURE__ */ z7.boolean()
});

var Subscription = /* @__PURE__ */ z8.object({
  id: /* @__PURE__ */ idSchema("sub"),
  org_id: /* @__PURE__ */ idSchema("org"),
  port_id: /* @__PURE__ */ idSchema("prt"),
  sku: /* @__PURE__ */ z8.string().min(1),
  term: Term,
  price_cents: Cents,
  currency: Currency,
  starts_at: IsoDateTime,
  ends_at: IsoDateTime,
  auto_renew: /* @__PURE__ */ z8.boolean(),
  state: SubscriptionState,
  provider_ref: /* @__PURE__ */ z8.string().nullable(),
  created_at: IsoDateTime,
  updated_at: IsoDateTime
});
var PortCarrier = /* @__PURE__ */ z8.object({
  id: /* @__PURE__ */ idSchema("car"),
  name: /* @__PURE__ */ z8.string().min(1),
  mcc_mnc: MccMnc,
  ip_stack: /* @__PURE__ */ IpStack.or(/* @__PURE__ */ z8.literal("unknown"))
});
var PortListeners = /* @__PURE__ */ z8.object({
  host: /* @__PURE__ */ z8.string().min(1),
  http_port: /* @__PURE__ */ z8.number().int().min(1).max(65535),
  socks_port: /* @__PURE__ */ z8.number().int().min(1).max(65535)
});
var PortCredentials = /* @__PURE__ */ z8.object({
  username: /* @__PURE__ */ z8.string().min(1),
  password: /* @__PURE__ */ z8.string().min(1),
  http: /* @__PURE__ */ ProxyCredentialDto.optional(),
  socks5: /* @__PURE__ */ ProxyCredentialDto.optional()
});
var PortRenewal = /* @__PURE__ */ z8.object({
  auto_renew: /* @__PURE__ */ z8.boolean(),
  ends_at: IsoDateTime,
  price_cents: Cents,
  can_renew: /* @__PURE__ */ z8.boolean()
});
var UsageToday = /* @__PURE__ */ z8.object({ bytes: /* @__PURE__ */ z8.number().int().min(0), cap_bytes: /* @__PURE__ */ z8.number().int().min(0) });
var Port = /* @__PURE__ */ z8.object({
  id: /* @__PURE__ */ idSchema("prt"),
  state: PortState,
  site_code: /* @__PURE__ */ z8.string().min(1),
  country: CountryCode,
  carrier: PortCarrier,
  operator: Operator,
  listeners: PortListeners,
  credentials: /* @__PURE__ */ PortCredentials.nullable(),
  allowlist: /* @__PURE__ */ z8.array(Cidr).max(MAX_ALLOWLIST_CIDRS),
  egress_v4: /* @__PURE__ */ z8.string().nullable(),
  egress_v6_prefix: /* @__PURE__ */ z8.string().nullable(),
  v4_is_nat64: /* @__PURE__ */ z8.boolean(),
  ip_since: /* @__PURE__ */ IsoDateTime.nullable(),
  rotation_interval_s: /* @__PURE__ */ z8.number().int().min(0),
  sticky_until: /* @__PURE__ */ IsoDateTime.nullable(),
  cooldown_until: /* @__PURE__ */ IsoDateTime.nullable(),
  last_rotation_at: /* @__PURE__ */ IsoDateTime.nullable(),
  telemetry_since: /* @__PURE__ */ IsoDateTime.nullable(),
  usage_today: UsageToday,
  uptime_30d_pct: /* @__PURE__ */ z8.number().min(0).max(100).nullable(),
  subscription: /* @__PURE__ */ Subscription.nullable(),
  evidence: Evidence,
  attestation: Evidence,
  network: /* @__PURE__ */ PortNetwork.optional(),
  modem_features: /* @__PURE__ */ ModemDeviceFeatures.nullable().optional(),
  capabilities: /* @__PURE__ */ PortCapabilitiesDto.nullable().optional(),
  renewal: /* @__PURE__ */ PortRenewal.nullable().optional(),
  renews_by: /* @__PURE__ */ z8.enum(RENEWS_BY).optional(),
  next_charge_at: /* @__PURE__ */ IsoDateTime.nullable().optional(),
  rotation_url: /* @__PURE__ */ z8.string().url().nullable().optional(),
  credential_version: /* @__PURE__ */ z8.number().int().min(1).optional().describe("Goes up whenever the host, port, login or password of either connection set changes; the same number `PUT /v1/ports/{id}/credentials` returns as `version`. Compare the pair (`id`, `credential_version`): when it changed, read the credentials again. Shown to read-only keys too.")
});
var RotatePendingResponse = /* @__PURE__ */ z8.object({ rotation_id: /* @__PURE__ */ idSchema("rot"), status: /* @__PURE__ */ z8.literal("pending") });
var RotationScheduleRequest = /* @__PURE__ */ z8.object({
  interval_s: /* @__PURE__ */ z8.number().int().refine((v) => v === 0 || v >= ROTATION_INTERVAL_MIN_S && v <= ROTATION_INTERVAL_MAX_S, {
    message: `interval_s must be 0 (sticky) or ${ROTATION_INTERVAL_MIN_S}..${ROTATION_INTERVAL_MAX_S}`
  })
});

import { z as z9 } from "zod";
var ReceiptGeo = /* @__PURE__ */ z9.object({
  country: /* @__PURE__ */ z9.string().nullable(),
  region: /* @__PURE__ */ z9.string().nullable(),
  sources: /* @__PURE__ */ z9.number().int().min(0)
});
var ReceiptReputation = /* @__PURE__ */ z9.object({
  flagged: /* @__PURE__ */ z9.boolean(),
  hosting: /* @__PURE__ */ z9.boolean(),
  scored_at: /* @__PURE__ */ IsoDateTime.nullable()
});
var ReceiptUnsigned = /* @__PURE__ */ z9.object({
  id: /* @__PURE__ */ idSchema("rot"),
  port_id: /* @__PURE__ */ idSchema("prt"),
  site_code: /* @__PURE__ */ z9.string().min(1),
  requested_by: RequestedBy,
  old_ip4: /* @__PURE__ */ z9.string().nullable(),
  new_ip4: /* @__PURE__ */ z9.string().nullable(),
  old_ip6_prefix: /* @__PURE__ */ z9.string().nullable(),
  new_ip6_prefix: /* @__PURE__ */ z9.string().nullable(),
  v4_is_nat64: /* @__PURE__ */ z9.boolean(),
  rotated: /* @__PURE__ */ z9.boolean(),
  attempts: /* @__PURE__ */ z9.number().int().min(0),
  elapsed_ms: /* @__PURE__ */ z9.number().int().min(0),
  reason: RotationReason,
  driver: /* @__PURE__ */ z9.string().min(1),
  carrier: /* @__PURE__ */ z9.string().min(1),
  mcc_mnc: MccMnc,
  asn: /* @__PURE__ */ z9.string().nullable(),
  geo: ReceiptGeo,
  reputation: /* @__PURE__ */ ReceiptReputation.nullable(),
  sticky_window_s: /* @__PURE__ */ z9.number().int().min(0),
  ip_shared_with_own_ports: /* @__PURE__ */ z9.number().int().min(0),
  sim_contract_class: ContractType,
  signed_at: IsoDateTime,
  key_id: /* @__PURE__ */ z9.string().regex(/^[a-z0-9-]+-\d{4}$/, "<site_code>-<yyyy>"),
  attestation: /* @__PURE__ */ z9.enum(["signed", "observed"]).optional()
});
var Receipt = /* @__PURE__ */ ReceiptUnsigned.extend({
  sig: /* @__PURE__ */ z9.string().regex(/^[A-Za-z0-9+/]+={0,2}$/, "base64").min(86)
});

import { z as z12 } from "zod";

import { z as z11 } from "zod";

import { z as z10 } from "zod";
var OrderNumber = /* @__PURE__ */ z10.string().regex(ORDER_NUMBER_RE, "PP-YYYY-NNNNNN");
var ANALYTICS_REF_RE = /^[0-9a-f]{20}$/;
var FulfilmentCredentials = /* @__PURE__ */ z10.object({
  host: /* @__PURE__ */ z10.string().min(1),
  http_port: /* @__PURE__ */ z10.number().int().positive().nullable(),
  socks_port: /* @__PURE__ */ z10.number().int().positive().nullable(),
  username: /* @__PURE__ */ z10.string().min(1),
  password: /* @__PURE__ */ z10.string().min(1),
  expires_at: /* @__PURE__ */ IsoDateTime.nullable(),
  http: /* @__PURE__ */ ProxyCredentialDto.optional(),
  socks5: /* @__PURE__ */ ProxyCredentialDto.optional()
});
var OrderItemUnit = /* @__PURE__ */ z10.object({
  unit: /* @__PURE__ */ z10.number().int().min(1),
  port_id: /* @__PURE__ */ idSchema("prt"),
  resource_url: /* @__PURE__ */ z10.string().nullable(),
  credentials: /* @__PURE__ */ FulfilmentCredentials.nullable()
});
var OrderItem = /* @__PURE__ */ z10.object({
  id: /* @__PURE__ */ idSchema("oi"),
  product_id: /* @__PURE__ */ idSchema("prod"),
  sku_snapshot: SkuSnapshot,
  quantity: /* @__PURE__ */ z10.number().int().min(1),
  unit_cents: Cents,
  total_cents: Cents,
  status: OrderItemStatus,
  fulfilment_ref: /* @__PURE__ */ z10.string().nullable(),
  attempts: /* @__PURE__ */ z10.number().int().min(0),
  last_error: /* @__PURE__ */ z10.string().nullable().optional(),
  customer_reason: /* @__PURE__ */ z10.string().nullable().optional(),
  resource_url: /* @__PURE__ */ z10.string().nullable(),
  credentials: /* @__PURE__ */ FulfilmentCredentials.nullable(),
  units: /* @__PURE__ */ z10.array(OrderItemUnit).optional(),
  updated_at: IsoDateTime
});
var Order = /* @__PURE__ */ z10.object({
  id: /* @__PURE__ */ idSchema("ord"),
  number: OrderNumber,
  customer_id: /* @__PURE__ */ idSchema("cus"),
  org_id: /* @__PURE__ */ idSchema("org"),
  status: OrderStatus,
  subtotal_cents: Cents,
  discount_cents: Cents,
  vat_rate_bps: /* @__PURE__ */ z10.number().int().min(0).max(1e4),
  vat_cents: Cents,
  total_cents: Cents,
  currency: Currency,
  payment_method: PaymentMethod,
  coupon_code: /* @__PURE__ */ z10.string().nullable(),
  items: /* @__PURE__ */ z10.array(OrderItem),
  paid_at: /* @__PURE__ */ IsoDateTime.nullable(),
  notes: /* @__PURE__ */ z10.string().nullable(),
  invoice_url: /* @__PURE__ */ z10.string().nullable(),
  payment_url: /* @__PURE__ */ z10.string().url().nullable().optional(),
  analytics_ref: /* @__PURE__ */ z10.string().regex(ANALYTICS_REF_RE).nullable().optional(),
  created_at: IsoDateTime,
  updated_at: IsoDateTime
});

var TrafficProtocolName = /* @__PURE__ */ z11.enum(TRAFFIC_PROTOCOLS);
var TrafficCredentials = /* @__PURE__ */ z11.object({
  host: /* @__PURE__ */ z11.string().min(1),
  http_port: /* @__PURE__ */ z11.number().int().positive(),
  socks_port: /* @__PURE__ */ z11.number().int().positive(),
  username_base: /* @__PURE__ */ z11.string().min(1),
  password: /* @__PURE__ */ z11.string().min(1)
});
var TrafficStatus = /* @__PURE__ */ z11.enum(["none", "active", "exhausted", "expired", "suspended"]);
var TrafficLimits = /* @__PURE__ */ z11.object({
  validity_days: /* @__PURE__ */ z11.number().int().min(0),
  kyb_tier: /* @__PURE__ */ z11.string(),
  t0_monthly_gb_cap: /* @__PURE__ */ z11.number().min(0),
  gb_bought_30d: /* @__PURE__ */ z11.number().min(0),
  gb_remaining_30d: /* @__PURE__ */ z11.number().min(0).nullable(),
  trial_available: /* @__PURE__ */ z11.boolean(),
  max_order_gb: /* @__PURE__ */ z11.number().int().min(1)
});
var TrafficInfo = /* @__PURE__ */ z11.object({
  id: /* @__PURE__ */ idSchema("pool").nullable(),
  status: TrafficStatus,
  gb_total: /* @__PURE__ */ z11.number().min(0),
  gb_used: /* @__PURE__ */ z11.number().min(0),
  gb_left: /* @__PURE__ */ z11.number().min(0),
  expires_at: /* @__PURE__ */ IsoDateTime.nullable(),
  enabled: /* @__PURE__ */ z11.boolean(),
  last_synced_at: /* @__PURE__ */ IsoDateTime.nullable(),
  created_at: /* @__PURE__ */ IsoDateTime.nullable().optional(),
  credentials: /* @__PURE__ */ TrafficCredentials.nullable(),
  credential_state: /* @__PURE__ */ z11.enum(["confirmed", "uncertain", "observed"]).optional(),
  credential_observed_at: /* @__PURE__ */ IsoDateTime.nullable().optional(),
  credentials_reset_at: /* @__PURE__ */ IsoDateTime.nullable().optional(),
  operation: /* @__PURE__ */ z11.object({ id: /* @__PURE__ */ z11.string(), action: /* @__PURE__ */ z11.string(), state: /* @__PURE__ */ z11.string(), submitted_at: /* @__PURE__ */ IsoDateTime.nullable(), observed_at: /* @__PURE__ */ IsoDateTime.nullable(), error_code: /* @__PURE__ */ z11.string().nullable() }).nullable().optional(),
  meter: /* @__PURE__ */ z11.object({ used_mb: /* @__PURE__ */ z11.number().finite().nonnegative().nullable(), cap_gb: /* @__PURE__ */ z11.number().finite().nonnegative().nullable(), observed_at: /* @__PURE__ */ IsoDateTime.nullable(), attempted_at: /* @__PURE__ */ IsoDateTime.nullable(), stale: /* @__PURE__ */ z11.boolean(), error_code: /* @__PURE__ */ z11.string().nullable(), source: /* @__PURE__ */ z11.literal("provider_raw_pak") }).optional(),
  availability: /* @__PURE__ */ z11.object({ can_connect: /* @__PURE__ */ z11.boolean(), status: /* @__PURE__ */ z11.enum(["available", "unavailable", "unknown"]), reason: /* @__PURE__ */ z11.string().nullable(), provider_enabled: /* @__PURE__ */ z11.boolean().nullable() }).optional(),
  history: /* @__PURE__ */ z11.object({ timezone: /* @__PURE__ */ z11.literal("UTC"), source: /* @__PURE__ */ z11.literal("local_snapshots"), coverage: /* @__PURE__ */ z11.enum(["partial", "unknown"]), observed_days: /* @__PURE__ */ z11.number().int().nonnegative(), missing_days: /* @__PURE__ */ z11.number().int().nonnegative(), generated_at: IsoDateTime }).optional(),
  usage_daily: /* @__PURE__ */ z11.array(/* @__PURE__ */ z11.object({ date: /* @__PURE__ */ z11.string().regex(/^\d{4}-\d{2}-\d{2}$/), gb: /* @__PURE__ */ z11.number().min(0) })),
  limits: TrafficLimits
});
var TrafficCountryRow = /* @__PURE__ */ z11.object({
  country: /* @__PURE__ */ z11.string().length(2),
  name: /* @__PURE__ */ z11.string().min(1),
  online: /* @__PURE__ */ z11.number().int().min(0)
});
var TrafficCountries = /* @__PURE__ */ z11.object({
  mobile: /* @__PURE__ */ z11.array(TrafficCountryRow),
  residential: /* @__PURE__ */ z11.array(TrafficCountryRow),
  totals: /* @__PURE__ */ z11.object({ mobile_online: /* @__PURE__ */ z11.number().int().min(0), residential_online: /* @__PURE__ */ z11.number().int().min(0), countries: /* @__PURE__ */ z11.number().int().min(0) }),
  generated_at: IsoDateTime,
  stale: /* @__PURE__ */ z11.boolean(),
  observed_at: /* @__PURE__ */ IsoDateTime.nullable().optional(),
  timestamp_basis: /* @__PURE__ */ z11.enum(["provider", "observed", "unknown"]).optional(),
  status: /* @__PURE__ */ z11.enum(["observed", "stale", "unavailable"]).optional(),
  refresh_after_seconds: /* @__PURE__ */ z11.number().int().positive().optional()
});
var BuildUrlResult = /* @__PURE__ */ z11.object({
  host: /* @__PURE__ */ z11.string().min(1),
  port: /* @__PURE__ */ z11.number().int().positive(),
  protocol: TrafficProtocolName,
  username: /* @__PURE__ */ z11.string().min(1),
  session: /* @__PURE__ */ z11.string().nullable(),
  url: /* @__PURE__ */ z11.string().min(1),
  url_masked: /* @__PURE__ */ z11.string().min(1),
  snippets: /* @__PURE__ */ z11.object({ curl: /* @__PURE__ */ z11.string(), python: /* @__PURE__ */ z11.string(), node: /* @__PURE__ */ z11.string(), playwright: /* @__PURE__ */ z11.string() }),
  stock: /* @__PURE__ */ z11.object({ status: /* @__PURE__ */ z11.enum(["observed_available", "unknown"]), observed_at: /* @__PURE__ */ IsoDateTime.nullable() }).optional()
});
var TrafficTestResult = /* @__PURE__ */ z11.object({
  ok: /* @__PURE__ */ z11.boolean(),
  exit_country: /* @__PURE__ */ z11.string().nullable(),
  country_verified: /* @__PURE__ */ z11.boolean(),
  exit_ip: /* @__PURE__ */ z11.string().nullable(),
  latency_ms: /* @__PURE__ */ z11.number().int().min(0).nullable(),
  error_code: /* @__PURE__ */ z11.string().optional(),
  simulated: /* @__PURE__ */ z11.boolean().optional()
});
var TrafficBuyResponse = /* @__PURE__ */ z11.object({ order: Order, payment_id: /* @__PURE__ */ idSchema("pay") });
var TrafficPricing = /* @__PURE__ */ z11.object({
  sku: /* @__PURE__ */ z11.string().min(1),
  currency: /* @__PURE__ */ z11.literal("EUR"),
  tiers: /* @__PURE__ */ z11.array(PriceTier),
  packages_gb: /* @__PURE__ */ z11.array(/* @__PURE__ */ z11.number().int().min(1)),
  max_order_gb: /* @__PURE__ */ z11.number().int().min(1),
  validity_days: /* @__PURE__ */ z11.number().int().min(0),
  t0_monthly_gb_cap: /* @__PURE__ */ z11.number().min(0),
  trial: /* @__PURE__ */ z11.object({ sku: /* @__PURE__ */ z11.string().min(1), gb: /* @__PURE__ */ z11.number().positive(), price_cents: Cents }).nullable(),
  available: /* @__PURE__ */ z11.boolean()
});

var PricingSku = /* @__PURE__ */ z12.object({
  sku: /* @__PURE__ */ z12.string().min(1),
  country: CountryCode,
  operator: Operator,
  term: PricingTerm,
  price_cents: Cents,
  currency: Currency,
  floor_cents: /* @__PURE__ */ Cents.optional(),
  evidence: Evidence,
  buy_via: /* @__PURE__ */ z12.enum(["ports", "cart"]),
  terms: /* @__PURE__ */ z12.object({ monthly: Cents, weekly: Cents, daily: Cents }).optional()
});
var LadderRung = /* @__PURE__ */ z12.object({ min_ports: /* @__PURE__ */ z12.number().int().min(1), discount_pct: /* @__PURE__ */ z12.number().min(0).max(100) });
var PricingResponse = /* @__PURE__ */ z12.object({
  currency_note: /* @__PURE__ */ z12.string(),
  updated_at: IsoDateTime,
  skus: /* @__PURE__ */ z12.array(PricingSku),
  ladder: /* @__PURE__ */ z12.array(LadderRung),
  term_ratios: /* @__PURE__ */ z12.object({ weekly: /* @__PURE__ */ z12.number().min(0).max(1), daily: /* @__PURE__ */ z12.number().min(0).max(1) }),
  trial: /* @__PURE__ */ z12.object({ price_cents: Cents, hours: /* @__PURE__ */ z12.number().int().min(1) }).optional(),
  traffic: /* @__PURE__ */ TrafficPricing.nullable().optional()
});
var InventoryItem = /* @__PURE__ */ z12.object({
  country: CountryCode,
  site_code: /* @__PURE__ */ z12.string().min(1),
  operator: Operator,
  carrier: /* @__PURE__ */ z12.string().min(1),
  carrier_id: /* @__PURE__ */ idSchema("car"),
  available: /* @__PURE__ */ z12.number().int().min(0),
  telemetry_hours_min: /* @__PURE__ */ z12.number().int().min(0).default(TELEMETRY_HOURS_MIN),
  waitlist: /* @__PURE__ */ z12.boolean()
});
var InventoryResponse = /* @__PURE__ */ z12.object({ data: /* @__PURE__ */ z12.array(InventoryItem) });
var QuoteResponse = /* @__PURE__ */ z12.object({
  unit_cents: Cents,
  discount_pct: /* @__PURE__ */ z12.number().min(0).max(100),
  total_cents: Cents,
  currency: Currency
});

import { z as z13 } from "zod";
var Pct2 = /* @__PURE__ */ z13.number().min(0).max(100);
var Incident = /* @__PURE__ */ z13.object({
  id: /* @__PURE__ */ idSchema("inc"),
  scope: IncidentScope,
  scope_id: /* @__PURE__ */ z13.string().nullable(),
  title: /* @__PURE__ */ z13.string().min(1),
  cause: /* @__PURE__ */ z13.string().nullable(),
  started_at: IsoDateTime,
  resolved_at: /* @__PURE__ */ IsoDateTime.nullable(),
  sla_excluded: /* @__PURE__ */ z13.boolean(),
  public: /* @__PURE__ */ z13.boolean()
});
var StatusSite = /* @__PURE__ */ z13.object({
  code: /* @__PURE__ */ z13.string().min(1),
  country: CountryCode,
  operator: Operator,
  status: SiteStatus,
  ports_live: /* @__PURE__ */ z13.number().int().min(0),
  uptime_30d_pct: /* @__PURE__ */ Pct2.nullable()
});
var StatusCarrier = /* @__PURE__ */ z13.object({
  id: /* @__PURE__ */ idSchema("car"),
  name: /* @__PURE__ */ z13.string().min(1),
  country: CountryCode,
  uptime_30d_pct: /* @__PURE__ */ Pct2.nullable(),
  rotation_first_attempt_pct: /* @__PURE__ */ Pct2.nullable(),
  rotation_p50_ms: /* @__PURE__ */ z13.number().min(0).nullable(),
  rotation_floor_pct: /* @__PURE__ */ Pct2.nullable()
});
var StatusResponse = /* @__PURE__ */ z13.object({
  updated_at: IsoDateTime,
  platform: PlatformStatus,
  sites: /* @__PURE__ */ z13.array(StatusSite),
  carriers: /* @__PURE__ */ z13.array(StatusCarrier),
  incidents: /* @__PURE__ */ z13.array(Incident),
  support: /* @__PURE__ */ z13.object({ median_first_response_min_30d: /* @__PURE__ */ z13.number().min(0).nullable() }),
  traffic: /* @__PURE__ */ z13.object({
    health: /* @__PURE__ */ SupplyHealth.nullable(),
    last_sync_at: /* @__PURE__ */ IsoDateTime.nullable(),
    countries_generated_at: /* @__PURE__ */ IsoDateTime.nullable()
  })
});
var WellKnownKey = /* @__PURE__ */ z13.object({
  key_id: /* @__PURE__ */ z13.string().min(1),
  site_code: /* @__PURE__ */ z13.string().min(1),
  alg: /* @__PURE__ */ z13.literal(RECEIPT_ALG),
  public_key_b64: /* @__PURE__ */ z13.string().min(1),
  valid_from: IsoDateTime,
  valid_to: IsoDateTime
});
var WellKnownKeys = /* @__PURE__ */ z13.object({ keys: /* @__PURE__ */ z13.array(WellKnownKey) });

import { z as z14 } from "zod";
var UsageGranularity = /* @__PURE__ */ z14.enum(["minute", "hour", "day"]);
var UsagePoint = /* @__PURE__ */ z14.object({
  ts: IsoDateTime,
  bytes_in: /* @__PURE__ */ z14.number().int().min(0),
  bytes_out: /* @__PURE__ */ z14.number().int().min(0),
  sessions_peak: /* @__PURE__ */ z14.number().int().min(0),
  conns_new: /* @__PURE__ */ z14.number().int().min(0),
  rotations: /* @__PURE__ */ z14.number().int().min(0)
});
var UsageResponse = /* @__PURE__ */ z14.object({ data: /* @__PURE__ */ z14.array(UsagePoint) });

import { z as z15 } from "zod";
var ApiKey = /* @__PURE__ */ z15.object({
  id: /* @__PURE__ */ idSchema("key"),
  project_id: /* @__PURE__ */ idSchema("prj"),
  prefix: /* @__PURE__ */ z15.string().min(1),
  scopes: /* @__PURE__ */ z15.array(ScopeSchema),
  expires_at: /* @__PURE__ */ IsoDateTime.nullable(),
  last_used_at: /* @__PURE__ */ IsoDateTime.nullable(),
  revoked_at: /* @__PURE__ */ IsoDateTime.nullable(),
  created_at: IsoDateTime
});

import { z as z16 } from "zod";
var ProblemNext = /* @__PURE__ */ z16.object({
  operation_id: /* @__PURE__ */ z16.string().min(1).optional(),
  method: /* @__PURE__ */ z16.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  path: /* @__PURE__ */ z16.string().min(1).optional(),
  hint: /* @__PURE__ */ z16.string().min(1)
});
var ProblemDetails = /* @__PURE__ */ z16.object({
  type: /* @__PURE__ */ z16.string().url().or(/* @__PURE__ */ z16.literal("about:blank")),
  title: /* @__PURE__ */ z16.string(),
  status: /* @__PURE__ */ z16.number().int().min(100).max(599),
  detail: /* @__PURE__ */ z16.string().optional(),
  instance: /* @__PURE__ */ z16.string().optional(),
  code: /* @__PURE__ */ z16.string().min(1),
  retry_after: /* @__PURE__ */ z16.number().int().min(0).optional(),
  errors: /* @__PURE__ */ z16.array(/* @__PURE__ */ z16.object({ path: /* @__PURE__ */ z16.string(), message: /* @__PURE__ */ z16.string() })).optional(),
  current_revision: /* @__PURE__ */ z16.number().int().min(1).optional(),
  next: /* @__PURE__ */ ProblemNext.optional(),
  shortfall_cents: /* @__PURE__ */ z16.number().int().min(1).optional()
});

import { z as z19 } from "zod";

import { z as z18 } from "zod";

import { z as z17 } from "zod";
var WalletBrowserDiagnosticEvent = /* @__PURE__ */ z17.enum([
  "wallet_auth_opened",
  "wallet_provider_selected",
  "wallet_connected",
  "wallet_connection_cancelled",
  "wallet_connection_failed",
  "wallet_signature_rejected",
  "wallet_checkout_resumed"
]);
var WalletDiagnosticEvent = /* @__PURE__ */ z17.enum([
  ...WalletBrowserDiagnosticEvent.options,
  "wallet_challenge_issued",
  "wallet_auth_failed",
  "wallet_verification_failed",
  "wallet_authenticated",
  "wallet_linked",
  "wallet_unlinked",
  "wallet_reauthenticated"
]);

var BrowserJourneyEvent = /* @__PURE__ */ z18.enum([
  "page_view",
  "product_selected",
  "pricing_viewed",
  "setup_guide_opened",
  "checkout_viewed",
  "checkout_step_viewed",
  "payment_method_selected",
  "payment_handoff",
  "help_requested",
  "invoice_returned"
]);
var JourneyEventName = /* @__PURE__ */ z18.enum([
  ...BrowserJourneyEvent.options,
  ...WalletDiagnosticEvent.options,
  "signup",
  "sign_in",
  "pool_configuration_saved",
  "pool_configuration_retired",
  "pool_connections_generated",
  "connection_tested",
  "first_traffic",
  "cart_updated",
  "checkout_created",
  "checkout_failed",
  "payment_confirmed",
  "payment_failed",
  "order_cancelled",
  "consent_changed",
  "preferences_updated",
  "note_added",
  "followup_planned",
  "followup_sent",
  "followup_suppressed",
  "followup_unknown",
  "coupon_issued"
]);
var AttributionPath = /* @__PURE__ */ z18.string().max(200).regex(/^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/]*$/);
var AttributionHost = /* @__PURE__ */ z18.string().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/);
var AttributionTag = /* @__PURE__ */ z18.string().regex(/^[a-z0-9._+~-](?:[a-z0-9 ._+~-]{0,78}[a-z0-9._+~-])?$/);
var SignupClient = /* @__PURE__ */ z18.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9 ._+/()-]{0,79}$/);

var Email = /* @__PURE__ */ z19.string().trim().toLowerCase().email().max(254);
var ReferralCode = /* @__PURE__ */ z19.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,32}$/, "4-32 letters, digits or dashes");
var Locale = /* @__PURE__ */ z19.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/, "BCP-47 like en or lt-LT");
var Customer = /* @__PURE__ */ z19.object({
  id: /* @__PURE__ */ idSchema("cus"),
  org_id: /* @__PURE__ */ idSchema("org"),
  email: /* @__PURE__ */ Email.nullable(),
  email_verified: /* @__PURE__ */ z19.boolean(),
  name: /* @__PURE__ */ z19.string().nullable(),
  locale: Locale,
  referral_code: ReferralCode,
  marketing_opt_in: /* @__PURE__ */ z19.boolean(),
  weekly_news_opt_in: /* @__PURE__ */ z19.boolean().optional(),
  status: CustomerStatus,
  created_at: IsoDateTime
});
var dropInvalid = (field) => field.optional().catch(void 0);
var SignupAttributionField = /* @__PURE__ */ z19.object({
  landing_path: /* @__PURE__ */ dropInvalid(AttributionPath),
  referrer_host: /* @__PURE__ */ dropInvalid(AttributionHost),
  utm_source: /* @__PURE__ */ dropInvalid(AttributionTag),
  utm_medium: /* @__PURE__ */ dropInvalid(AttributionTag),
  utm_campaign: /* @__PURE__ */ dropInvalid(AttributionTag)
}).optional().catch(void 0).describe("Optional. Where the visit that creates the account began: first page path, referring host, utm_source, utm_medium, utm_campaign. Invalid values are dropped; the account is created either way.");
var ACCOUNT_TERMS = "Required, and `true` only when the account holder has accepted the terms of service.";
var CreateAccountRequest = /* @__PURE__ */ z19.object({
  accept_terms: /* @__PURE__ */ z19.literal(true).describe(ACCOUNT_TERMS),
  terms_version: /* @__PURE__ */ z19.string().trim().min(1).max(40).optional(),
  client: /* @__PURE__ */ SignupClient.optional().catch(void 0).describe("Optional. The program's name, kept with the sign-up record: 1 to 80 letters, digits, spaces and ._+/()-. An invalid value is dropped; the account is created either way."),
  locale: /* @__PURE__ */ Locale.optional(),
  attribution: SignupAttributionField
});
var CreateAccountResponse = /* @__PURE__ */ z19.object({
  customer: Customer,
  api_key: /* @__PURE__ */ z19.string().min(1).describe("The secret key, shown once. It holds every scope."),
  key: /* @__PURE__ */ ApiKey.pick({ id: true, prefix: true, scopes: true, created_at: true, expires_at: true }),
  project_id: /* @__PURE__ */ idSchema("prj"),
  start: /* @__PURE__ */ z19.string().url()
});

import { z as z20 } from "zod";
var BillingAddress = /* @__PURE__ */ z20.object({
  line1: /* @__PURE__ */ z20.string().trim().min(1).max(200),
  line2: /* @__PURE__ */ z20.string().trim().max(200).nullable().default(null),
  city: /* @__PURE__ */ z20.string().trim().min(1).max(120),
  postal_code: /* @__PURE__ */ z20.string().trim().min(1).max(20),
  country: CountryCode
});
var VatId = /* @__PURE__ */ z20.string().trim().toUpperCase().regex(/^[A-Z]{2}[A-Z0-9]{2,12}$/, "EU VAT id like LT123456789");

import { z as z22 } from "zod";

import { z as z21 } from "zod";
var WalletLedgerEntry = /* @__PURE__ */ z21.object({
  id: /* @__PURE__ */ z21.string().min(1),
  type: LedgerEntryType,
  amount_cents: SignedCents,
  balance_after_cents: /* @__PURE__ */ SignedCents.nullable(),
  ref_type: /* @__PURE__ */ z21.string().nullable(),
  ref_id: /* @__PURE__ */ z21.string().nullable(),
  description: /* @__PURE__ */ z21.string().nullable(),
  item_kinds: /* @__PURE__ */ z21.array(ProductKind).optional(),
  port_id: /* @__PURE__ */ idSchema("prt").nullable().optional(),
  created_at: IsoDateTime
});
var WalletResponse = /* @__PURE__ */ z21.object({
  balance_cents: SignedCents,
  currency: Currency,
  cap_cents: /* @__PURE__ */ z21.number().int().min(0),
  entries: /* @__PURE__ */ z21.array(WalletLedgerEntry),
  next_cursor: /* @__PURE__ */ z21.string().nullable().default(null)
});
var TopupPaymentMethod = /* @__PURE__ */ z21.enum(["stripe", "coingate", "nowpayments", "bank_transfer", "mock"]);
var Topup = /* @__PURE__ */ z21.object({
  id: /* @__PURE__ */ idSchema("pay"),
  kind: /* @__PURE__ */ z21.literal("topup"),
  amount_cents: /* @__PURE__ */ z21.number().int().min(TOPUP_MIN_CENTS),
  currency: Currency,
  provider: TopupPaymentMethod,
  provider_ref: /* @__PURE__ */ z21.string().min(1),
  status: /* @__PURE__ */ z21.enum(["pending", "succeeded", "failed", "refunded", "expired"]),
  created_at: IsoDateTime
});

var CouponCode = /* @__PURE__ */ z22.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,32}$/, "coupon code");
var OrgBilling = /* @__PURE__ */ z22.object({
  legal_name: /* @__PURE__ */ z22.string().trim().min(2).max(200),
  country: CountryCode,
  vat_id: /* @__PURE__ */ VatId.nullable(),
  billing_address: /* @__PURE__ */ BillingAddress.nullable()
}).partial();
var CheckoutTopup = /* @__PURE__ */ z22.object({
  amount_cents: /* @__PURE__ */ z22.number().int().min(TOPUP_MIN_CENTS).max(TOPUP_MAX_CENTS),
  payment_method: /* @__PURE__ */ z22.enum(["stripe", "coingate", "nowpayments", "mock"])
});
var CheckoutRequest = /* @__PURE__ */ z22.object({
  payment_method: PaymentMethod,
  topup: /* @__PURE__ */ CheckoutTopup.optional().describe(`Only with \`payment_method: wallet\`. When the balance is below the total, the order is created and one payment page opens for this top-up (${TOPUP_MIN_CENTS} to ${TOPUP_MAX_CENTS} cents, at least what the balance is short by). Once it is paid, the order is paid from the wallet and the rest stays on the balance; the answer has the shape of the top-up's method, with its \`redirect_url\`. When the balance already covers the total no page opens and nothing is added.`),
  expected_subtotal_cents: /* @__PURE__ */ Cents.max(Number.MAX_SAFE_INTEGER).optional(),
  coupon_code: /* @__PURE__ */ CouponCode.optional(),
  org_billing: /* @__PURE__ */ OrgBilling.optional(),
  accept_terms: /* @__PURE__ */ z22.literal(true, { errorMap: () => ({ message: "accept the terms, the acceptable-use policy and the immediate start of the service" }) }),
  terms_version: /* @__PURE__ */ z22.string().trim().min(1).max(40).optional(),
  auto_renew: /* @__PURE__ */ z22.boolean().optional().describe("Monthly partner-network ports in the order only (weekly and 24-hour ports are never charged to a card). Absent or `true`: auto-renew stays on; when card renewals are switched on for the shop, with `stripe` the card paid with is saved for renewals, under the sentence the card payment page shows with its required terms box (the sum of the ports' fixed renewal prices, charged before each renewal); otherwise no card is saved. `false`: while card renewals are switched on, those ports are delivered with auto-renew off and no card is saved; while they are off the field is ignored, as is any card.")
});
var BankInstructions = /* @__PURE__ */ z22.object({
  iban: /* @__PURE__ */ z22.string().min(15),
  bic: /* @__PURE__ */ z22.string().min(8).max(11),
  beneficiary: /* @__PURE__ */ z22.string().min(1),
  reference: /* @__PURE__ */ z22.string().min(1),
  amount_cents: Cents,
  currency: Currency,
  amount: /* @__PURE__ */ z22.string().min(1)
});
var TopupRedirectResponse = /* @__PURE__ */ z22.object({ topup: Topup, redirect_url: /* @__PURE__ */ z22.string().url() });
var TopupBankResponse = /* @__PURE__ */ z22.object({ topup: Topup, bank: BankInstructions });
var TopupResponse = /* @__PURE__ */ z22.discriminatedUnion("method", [
  /* @__PURE__ */ TopupRedirectResponse.extend({ method: /* @__PURE__ */ z22.literal("stripe") }),
  /* @__PURE__ */ TopupRedirectResponse.extend({ method: /* @__PURE__ */ z22.literal("coingate") }),
  /* @__PURE__ */ TopupRedirectResponse.extend({ method: /* @__PURE__ */ z22.literal("nowpayments") }),
  /* @__PURE__ */ TopupRedirectResponse.extend({ method: /* @__PURE__ */ z22.literal("mock") }),
  /* @__PURE__ */ TopupBankResponse.extend({ method: /* @__PURE__ */ z22.literal("bank_transfer") })
]);

import { z as z23 } from "zod";
var PaymentStatusResponse = /* @__PURE__ */ z23.object({
  id: /* @__PURE__ */ idSchema("pay"),
  kind: /* @__PURE__ */ z23.enum(["order", "topup"]),
  status: PaymentStatus,
  amount_cents: /* @__PURE__ */ z23.number().int(),
  currency: Currency,
  method: PaymentProvider,
  redirect_url: /* @__PURE__ */ z23.string().url().nullable().describe("The hosted payment page while the payment is `pending`; null once it is not."),
  order_id: /* @__PURE__ */ idSchema("ord").nullable(),
  created_at: IsoDateTime,
  confirmed_at: /* @__PURE__ */ IsoDateTime.nullable(),
  refused_tries: /* @__PURE__ */ z23.number().int().min(0).default(0).describe("Card tries the card service refused for this payment; 0 when none. Counted since the field was added."),
  last_refused_at: /* @__PURE__ */ IsoDateTime.nullable().default(null).describe("When the latest refused card try was reported; null when none.")
});

import { z as z24 } from "zod";
var SUPPORT_TICKET_STATUSES = ["open", "waiting_customer", "solved"];
var SUPPORT_SOURCES = ["web", "api", "telegram"];
var SUPPORT_EVENT_TYPES = ["status_changed", "looking_into_it", "holder_changed", "proposal", "proposal_decided", "owner_action", "erased"];
var SUPPORT_TOPICS = ["payment", "delivery", "port", "other"];
var SUPPORT_REF_PREFIXES = ["ord", "pay", "prt", "key"];
var SUPPORT_LIMITS = {
  new_tickets_per_day: 5,
  messages_per_hour: 30,
  message_chars: 4e3,
  open_tickets: 20,
  subject_chars: 140,
  refs: 4
};
var SUPPORT_SECRET_MASK = "[hidden]";
var withoutNul = (value) => !value.includes("\0");
var SupportMessageText = /* @__PURE__ */ z24.string().trim().min(1).max(SUPPORT_LIMITS.message_chars).refine(withoutNul, "Invalid character").describe(`1 to ${SUPPORT_LIMITS.message_chars} characters. Secret-shaped text (a password, key or token) is stored replaced by ${SUPPORT_SECRET_MASK}.`);
var SupportTicketView = /* @__PURE__ */ z24.object({
  id: /* @__PURE__ */ idSchema("tkt"),
  number: /* @__PURE__ */ z24.string().describe("T-0001"),
  subject: /* @__PURE__ */ z24.string(),
  topic: /* @__PURE__ */ z24.enum(SUPPORT_TOPICS),
  status: /* @__PURE__ */ z24.enum(SUPPORT_TICKET_STATUSES),
  source: /* @__PURE__ */ z24.enum(SUPPORT_SOURCES),
  refs: /* @__PURE__ */ z24.array(/* @__PURE__ */ z24.string()),
  context: /* @__PURE__ */ z24.object({ page_path: /* @__PURE__ */ z24.string().optional(), problem_code: /* @__PURE__ */ z24.string().optional() }),
  unread: /* @__PURE__ */ z24.boolean().describe("True when a reply arrived after you last read the ticket."),
  created_at: IsoDateTime,
  last_message_at: IsoDateTime,
  solved_at: /* @__PURE__ */ IsoDateTime.nullable()
});
var SUPPORT_ATTACHMENT_TYPES = ["image/png", "image/jpeg"];
var SUPPORT_ATTACHMENT_LIMITS = { per_message: 3, bytes: 1024 * 1024, per_hour: 30, per_day: 60, per_account: 300 };
var SupportAttachmentView = /* @__PURE__ */ z24.object({
  id: /* @__PURE__ */ idSchema("tka"),
  content_type: /* @__PURE__ */ z24.enum(SUPPORT_ATTACHMENT_TYPES),
  size_bytes: /* @__PURE__ */ z24.number().int().positive(),
  created_at: IsoDateTime
});
var SUPPORT_AUTHORS = ["customer", "support", "assistant", "system"];
var SupportMessageView = /* @__PURE__ */ z24.object({
  id: /* @__PURE__ */ idSchema("tkm"),
  ticket_id: /* @__PURE__ */ idSchema("tkt"),
  kind: /* @__PURE__ */ z24.enum(["message", "event"]),
  author: /* @__PURE__ */ z24.enum(SUPPORT_AUTHORS),
  text: /* @__PURE__ */ z24.string().nullable(),
  secret_hidden: /* @__PURE__ */ z24.boolean().describe(`True when secret-shaped text was replaced by ${SUPPORT_SECRET_MASK} before the message was stored.`),
  event: /* @__PURE__ */ z24.object({ type: /* @__PURE__ */ z24.enum(SUPPORT_EVENT_TYPES), from: /* @__PURE__ */ z24.enum(SUPPORT_TICKET_STATUSES).nullable(), to: /* @__PURE__ */ z24.enum(SUPPORT_TICKET_STATUSES).nullable() }).nullable().describe("Set on event rows: a status change names from and to."),
  client_message_id: /* @__PURE__ */ z24.string().nullable(),
  created_at: IsoDateTime,
  attachments: /* @__PURE__ */ z24.array(SupportAttachmentView).optional().describe("The screenshots sent with the message.")
});
var SupportTicketResponse = /* @__PURE__ */ z24.object({ ticket: SupportTicketView });
var CreateSupportTicketResponse = /* @__PURE__ */ z24.object({ ticket: SupportTicketView, message: SupportMessageView });
var SupportMessageResponse = /* @__PURE__ */ z24.object({ ticket: SupportTicketView, message: SupportMessageView });
var SupportTicketsResponse = /* @__PURE__ */ z24.object({ data: /* @__PURE__ */ z24.array(SupportTicketView), next_cursor: /* @__PURE__ */ z24.string().nullable() });
var SupportMessagesResponse = /* @__PURE__ */ z24.object({ data: /* @__PURE__ */ z24.array(SupportMessageView), has_more: /* @__PURE__ */ z24.boolean() });

import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
function canonicalize(value) {
  return JSON.stringify(sortKeys(value));
}
function sortKeys(value) {
  if (Array.isArray(value))
    return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const src = value;
    const out = {};
    for (const key of Object.keys(src).sort()) {
      if (key === "sig")
        continue;
      const v = src[key];
      if (v === void 0)
        continue;
      out[key] = sortKeys(v);
    }
    return out;
  }
  return value;
}
var SPKI_PREFIX = /* @__PURE__ */ Buffer.from("302a300506032b6570032100", "hex");
function toPublicKey(key) {
  if (typeof key === "object" && !(key instanceof Uint8Array))
    return key;
  if (typeof key === "string" && key.includes("-----BEGIN"))
    return createPublicKey(key);
  const raw = typeof key === "string" ? Buffer.from(key, "base64") : Buffer.from(key);
  if (raw.length === 32)
    return createPublicKey({ key: Buffer.concat([SPKI_PREFIX, raw]), format: "der", type: "spki" });
  return createPublicKey({ key: raw, format: "der", type: "spki" });
}
function verifyReceipt(receipt, publicKey) {
  const parsed = Receipt.safeParse(receipt);
  if (!parsed.success)
    return false;
  try {
    const { sig, ...unsigned } = parsed.data;
    return verify(null, Buffer.from(canonicalize(unsigned), "utf8"), toPublicKey(publicKey), Buffer.from(sig, "base64"));
  } catch {
    return false;
  }
}
function verifyReceiptWithKeys(receipt, keys) {
  const parsed = Receipt.safeParse(receipt);
  if (!parsed.success)
    return { ok: false, key_id: null, reason: "invalid_receipt" };
  const key = keys.find((k) => k.key_id === parsed.data.key_id);
  if (!key)
    return { ok: false, key_id: parsed.data.key_id, reason: "unknown_key" };
  const ok = verifyReceipt(parsed.data, key.public_key_b64);
  return { ok, key_id: key.key_id, reason: ok ? "ok" : "bad_signature" };
}

function trafficSnapshotGbPerUnit(snapshot) {
  if (snapshot.gb_per_unit !== void 0) {
    if (typeof snapshot.gb_per_unit !== "number" || !Number.isFinite(snapshot.gb_per_unit) || snapshot.gb_per_unit <= 0) {
      throw new RangeError("The saved traffic quantity must be a positive finite number");
    }
    return snapshot.gb_per_unit;
  }
  const upstreamRef = snapshot.upstream_ref ?? snapshot.upstreamRef;
  return snapshot.sku === "traffic-trial" || typeof upstreamRef === "string" && upstreamRef.endsWith(":trial") ? 0.5 : 1;
}

var SERVER_NAME = "portproof";
var SERVER_VERSION = "0.2.6";
var USER_AGENT = `portproof-mcp/${SERVER_VERSION}`;
var DEFAULT_API_URL = "https://api.portproof.org";
var DEFAULT_TIMEOUT_MS = 3e4;
var ROTATE_TIMEOUT_MS = 2e5;
var ROTATION_POLL_INTERVAL_MS = 5e3;
var ROTATION_TOTAL_WAIT_MS = 18e4;
function normaliseBaseUrl(raw) {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  const origin = trimmed === "" ? DEFAULT_API_URL : trimmed;
  return origin.endsWith("/v1") ? origin : `${origin}/v1`;
}
function shopOrigin(baseUrl) {
  let url;
  try {
    url = new URL(baseUrl);
  } catch {
    return null;
  }
  if (!url.hostname.startsWith("api.")) return null;
  const port = url.port === "" ? "" : `:${url.port}`;
  return `${url.protocol}//${url.hostname.slice("api.".length)}${port}`;
}
function loadConfig(env = process.env) {
  const key = env.PORTPROOF_API_KEY?.trim();
  return {
    baseUrl: normaliseBaseUrl(env.PORTPROOF_API_URL),
    apiKey: key === void 0 || key === "" ? void 0 : key
  };
}

var ApiProblemError = class _ApiProblemError extends Error {
  body;
  constructor(body) {
    super(body.detail ? `${body.code}: ${body.detail}` : `${body.code}: ${body.title}`);
    this.name = "ApiProblemError";
    this.body = body;
  }
  get code() {
    return this.body.code;
  }
  get status() {
    return this.body.status;
  }
  static local(code, title, detail, status = 0) {
    const body = { code, status, title };
    if (detail !== void 0) body.detail = detail;
    return new _ApiProblemError(body);
  }
  static fromResponse(status, json, rawText, url) {
    const parsed = ProblemDetails.safeParse(json);
    if (parsed.success) {
      const p = parsed.data;
      const body = { code: p.code, status: p.status, title: p.title };
      if (p.detail !== void 0) body.detail = p.detail;
      if (p.instance !== void 0) body.instance = p.instance;
      if (p.retry_after !== void 0) body.retry_after = p.retry_after;
      if (p.errors !== void 0) body.errors = p.errors;
      if (p.next !== void 0) body.next = p.next;
      if (p.shortfall_cents !== void 0) body.shortfall_cents = p.shortfall_cents;
      return new _ApiProblemError(body);
    }
    if (json && typeof json === "object" && typeof json.code === "string") {
      const j = json;
      const body = {
        code: j.code,
        status,
        title: typeof j.title === "string" ? j.title : `HTTP ${status}`
      };
      if (typeof j.detail === "string") body.detail = j.detail;
      if (typeof j.retry_after === "number") body.retry_after = j.retry_after;
      return new _ApiProblemError(body);
    }
    const snippet = rawText.length > 200 ? `${rawText.slice(0, 200)}\u2026` : rawText;
    return new _ApiProblemError({
      code: "http_error",
      status,
      title: `HTTP ${status}`,
      detail: `Non-problem+json response from ${url}${snippet ? `: ${snippet}` : ""}`
    });
  }
  static fromTransport(err, url, timeoutMs) {
    const name = err instanceof Error ? err.name : "";
    if (name === "TimeoutError" || name === "AbortError") {
      return _ApiProblemError.local(
        "timeout",
        "API request timed out",
        `${url} did not respond within ${timeoutMs} ms`
      );
    }
    const cause = err instanceof Error ? err.cause instanceof Error ? err.cause.message : err.message : String(err);
    return _ApiProblemError.local(
      "api_unreachable",
      "Portproof API unreachable",
      `Could not reach ${url} (${cause}). Is the API running? Check PORTPROOF_API_URL.`
    );
  }
};

var PortPage = paginated(Port);
function apiOrigin(baseUrl) {
  return baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "");
}
var ApiClient = class {
  baseUrl;
  wellKnownKeysUrl;
  shopOrigin;
  apiKey;
  fetchImpl;
  timeoutMs;
  warn;
  constructor(opts) {
    this.baseUrl = opts.baseUrl.replace(/\/+$/, "");
    this.wellKnownKeysUrl = apiOrigin(this.baseUrl) + WELL_KNOWN_KEYS_PATH;
    this.shopOrigin = shopOrigin(this.baseUrl);
    this.apiKey = opts.apiKey;
    this.fetchImpl = opts.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.warn = opts.warn ?? ((m) => console.error(`[portproof-mcp] ${m}`));
  }
  get hasApiKey() {
    return Boolean(this.apiKey);
  }
  useApiKey(key) {
    this.apiKey = key;
  }
  async request(method, path, opts = {}) {
    const url = new URL((opts.root ? apiOrigin(this.baseUrl) : this.baseUrl) + path);
    for (const [k, v] of Object.entries(opts.query ?? {})) {
      if (v !== void 0) url.searchParams.set(k, String(v));
    }
    const headers = {
      accept: "application/json, application/problem+json",
      "user-agent": USER_AGENT
    };
    const auth = opts.auth ?? "required";
    if (auth !== "none" && this.apiKey) headers.authorization = `Bearer ${this.apiKey}`;
    else if (auth === "required") {
      throw ApiProblemError.local(
        "config_missing",
        "PORTPROOF_API_KEY is not set",
        "This tool needs a customer API key. Set PORTPROOF_API_KEY (pk_live_...) in the MCP server environment, or make a new account with create_account (it asks the user first)."
      );
    }
    if (opts.body !== void 0) headers["content-type"] = "application/json";
    if (opts.idempotencyKey !== void 0) headers["idempotency-key"] = opts.idempotencyKey;
    const timeoutMs = opts.timeoutMs ?? this.timeoutMs;
    let res;
    try {
      res = await this.fetchImpl(url, {
        method,
        headers,
        body: opts.body !== void 0 ? JSON.stringify(opts.body) : void 0,
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (err) {
      throw ApiProblemError.fromTransport(err, url.toString(), timeoutMs);
    }
    const text = await res.text();
    const json = parseJson(text);
    if (!res.ok) throw ApiProblemError.fromResponse(res.status, json, text, url.toString());
    return { status: res.status, data: json };
  }
  lenient(schema, data, label) {
    const parsed = schema.safeParse(data);
    if (parsed.success) return parsed.data;
    const first = parsed.error.issues[0];
    this.warn(
      `${label}: response does not match the shared schema (${first ? `${first.path.map(String).join(".") || "<root>"}: ${first.message}` : "unknown issue"}); passing it through`
    );
    return data;
  }
  async getPricing() {
    const r = await this.request("GET", "/pricing", { auth: "optional" });
    return this.lenient(PricingResponse, r.data, "GET /pricing");
  }
  async getInventory(query) {
    const r = await this.request("GET", "/inventory", { query, auth: "optional" });
    return this.lenient(InventoryResponse, r.data, "GET /inventory");
  }
  async postQuote(body) {
    const r = await this.request("POST", "/quotes", {
      body,
      auth: "optional",
      idempotencyKey: `quote-${randomUUID()}`
    });
    return this.lenient(QuoteResponse, r.data, "POST /quotes");
  }
  async getStatus() {
    const r = await this.request("GET", "/status", { auth: "optional" });
    return this.lenient(StatusResponse, r.data, "GET /status");
  }
  async getWellKnownKeys() {
    const r = await this.request("GET", WELL_KNOWN_KEYS_PATH, { auth: "optional", root: true });
    return this.lenient(WellKnownKeys, r.data, `GET ${WELL_KNOWN_KEYS_PATH}`);
  }
  async listPorts(query) {
    const r = await this.request("GET", "/ports", { query });
    return this.lenient(PortPage, r.data, "GET /ports");
  }
  async getPort(portId) {
    const r = await this.request("GET", `/ports/${encodeURIComponent(portId)}`);
    return this.lenient(Port, r.data, "GET /ports/{id}");
  }
  async createPort(body, idempotencyKey) {
    const r = await this.request("POST", "/ports", { body, idempotencyKey });
    return { status: r.status, data: this.lenient(Port, r.data, "POST /ports") };
  }
  async rotatePort(portId, idempotencyKey) {
    const r = await this.request("POST", `/ports/${encodeURIComponent(portId)}/rotate`, {
      body: { wait: true },
      idempotencyKey,
      timeoutMs: ROTATE_TIMEOUT_MS
    });
    return this.rotationOutcome(r, "POST /ports/{id}/rotate");
  }
  async getRotationStatus(portId, rotationId) {
    const r = await this.request(
      "GET",
      `/ports/${encodeURIComponent(portId)}/rotation/${encodeURIComponent(rotationId)}`
    );
    return this.rotationOutcome(r, "GET /ports/{id}/rotation/{rotation_id}");
  }
  rotationOutcome(r, label) {
    if (r.status === 202) {
      return {
        kind: "pending",
        pending: this.lenient(RotatePendingResponse, r.data, `${label} 202`)
      };
    }
    return { kind: "receipt", receipt: this.lenient(Receipt, r.data, label) };
  }
  async renewPort(portId, idempotencyKey, expectedEndsAt) {
    const r = await this.request("POST", `/ports/${encodeURIComponent(portId)}/renew`, {
      idempotencyKey,
      ...expectedEndsAt === void 0 ? {} : { body: { expected_ends_at: expectedEndsAt } }
    });
    return this.lenient(Subscription, r.data, "POST /ports/{id}/renew");
  }
  async setAutoRenew(portId, enabled, idempotencyKey) {
    const r = await this.request("PUT", `/ports/${encodeURIComponent(portId)}/auto-renew`, {
      body: { enabled },
      idempotencyKey
    });
    return this.lenient(Subscription, r.data, "PUT /ports/{id}/auto-renew");
  }
  async setRotationSchedule(portId, intervalS, idempotencyKey) {
    const r = await this.request("PUT", `/ports/${encodeURIComponent(portId)}/rotation`, {
      body: { interval_s: intervalS },
      idempotencyKey
    });
    return this.lenient(Port, r.data, "PUT /ports/{id}/rotation");
  }
  async getPassport(portId) {
    const r = await this.request("GET", `/ports/${encodeURIComponent(portId)}/passport`, {
      query: { format: "json" }
    });
    return this.lenient(Passport, r.data, "GET /ports/{id}/passport");
  }
  async getReceipt(receiptId) {
    const r = await this.request("GET", `/receipts/${encodeURIComponent(receiptId)}`);
    return this.lenient(Receipt, r.data, "GET /receipts/{id}");
  }
  async getTraffic() {
    const r = await this.request("GET", "/traffic");
    return this.lenient(TrafficInfo, r.data, "GET /traffic");
  }
  async getTrafficCountries() {
    const r = await this.request("GET", "/traffic/countries", { auth: "optional" });
    return this.lenient(TrafficCountries, r.data, "GET /traffic/countries");
  }
  async buildProxyUrl(body) {
    const r = await this.request("POST", "/traffic/build-url", { body });
    return this.lenient(BuildUrlResult, r.data, "POST /traffic/build-url");
  }
  async testConnection(body) {
    const r = await this.request("POST", "/traffic/test", { body });
    return this.lenient(TrafficTestResult, r.data, "POST /traffic/test");
  }
  async buyTraffic(body, idempotencyKey) {
    const r = await this.request("POST", "/traffic/buy", { body, idempotencyKey });
    return this.lenient(TrafficBuyResponse, r.data, "POST /traffic/buy");
  }
  async createAccount(body) {
    const r = await this.request("POST", "/accounts", { body, auth: "none" });
    return this.lenient(CreateAccountResponse, r.data, "POST /accounts");
  }
  async getCheckoutMethods() {
    const r = await this.request("GET", "/checkout/methods", { auth: "optional" });
    const data = r.data;
    return { methods: data.methods, kinds: data.kinds ?? {} };
  }
  async createTopup(body, idempotencyKey) {
    const r = await this.request("POST", "/wallet/topup", { body, idempotencyKey });
    return this.lenient(TopupResponse, r.data, "POST /wallet/topup");
  }
  async getPayment(paymentId) {
    const r = await this.request("GET", `/payments/${encodeURIComponent(paymentId)}`);
    return this.lenient(PaymentStatusResponse, r.data, "GET /payments/{id}");
  }
  async getWallet() {
    const r = await this.request("GET", "/wallet");
    return this.lenient(WalletResponse, r.data, "GET /wallet");
  }
  async createTicket(body) {
    const r = await this.request("POST", "/support/tickets", { body });
    return this.lenient(CreateSupportTicketResponse, r.data, "POST /support/tickets");
  }
  async listTickets(query) {
    const r = await this.request("GET", "/support/tickets", { query });
    return this.lenient(SupportTicketsResponse, r.data, "GET /support/tickets");
  }
  async getTicket(ticketId) {
    const r = await this.request("GET", `/support/tickets/${encodeURIComponent(ticketId)}`);
    return this.lenient(SupportTicketResponse, r.data, "GET /support/tickets/{id}");
  }
  async listTicketMessages(ticketId, query) {
    const r = await this.request("GET", `/support/tickets/${encodeURIComponent(ticketId)}/messages`, { query });
    return this.lenient(SupportMessagesResponse, r.data, "GET /support/tickets/{id}/messages");
  }
  async replyTicket(ticketId, body) {
    const r = await this.request("POST", `/support/tickets/${encodeURIComponent(ticketId)}/messages`, { body });
    return this.lenient(SupportMessageResponse, r.data, "POST /support/tickets/{id}/messages");
  }
  async getUsage(query) {
    const r = await this.request("GET", "/usage", { query });
    return this.lenient(UsageResponse, r.data, "GET /usage");
  }
};
function parseJson(text) {
  if (text.trim() === "") return void 0;
  try {
    return JSON.parse(text);
  } catch {
    return void 0;
  }
}

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { z as z25 } from "zod";
var CountryCode2 = z25.string().regex(/^[A-Z]{2}$/, "ISO-3166 alpha-2");
var IsoDateTime2 = z25.iso.datetime({ offset: true });
var ProductSku2 = z25.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/, "lower-case slug");
var Term2 = z25.enum(Term.options);
var UsageGranularity2 = z25.enum(UsageGranularity.options);
var PortNetwork2 = z25.enum(PORT_NETWORKS);
function idSchema2(prefix) {
  return z25.templateLiteral([prefix, "_", z25.string()]).refine((v) => isId(v, prefix), { message: `expected ${prefix}_<ULID>` });
}
var IdempotencyKey = z25.string().min(1).max(255).regex(/^[\x21-\x7e]+$/, "printable ASCII without whitespace");
var ConfirmFields = {
  confirm: z25.boolean().describe(
    "Must be exactly true. Set it only after the user has agreed to this specific action."
  ),
  idempotency_key: IdempotencyKey.describe(
    "Caller-chosen unique key (e.g. a UUID). Re-sending the same key with the same input replays the stored result instead of acting twice."
  )
};
var Confirmation = z25.object(ConfirmFields);
var SearchInventoryInput = z25.object({
  country: CountryCode2.optional().describe('ISO-3166 alpha-2, e.g. "LT"'),
  carrier: z25.string().min(1).optional().describe("Carrier name filter, exactly as search_inventory returns it")
});
var PortSku = ProductSku2.describe('SKU from get_pricing (field skus), e.g. "lt-4g"');
var QuoteInput = z25.object({
  sku: PortSku,
  term: Term2,
  quantity: z25.number().int().min(1).max(1e3)
});
var BuyPortInput = z25.object({
  sku: PortSku,
  term: Term2,
  carrier_id: idSchema2("car").optional().describe("Pin a carrier (from search_inventory); omit for any"),
  auto_renew: z25.boolean().optional(),
  ...ConfirmFields
});
var ListPortsInput = z25.object({
  limit: z25.number().int().min(1).max(200).optional().describe("Page size, default 50"),
  cursor: z25.string().min(1).optional().describe("next_cursor from the previous page")
});
var PortIdInput = z25.object({ port_id: idSchema2("prt") });
var RotateInput = z25.object({
  port_id: idSchema2("prt"),
  ...ConfirmFields
});
var RenewPortInput = z25.object({
  port_id: idSchema2("prt"),
  expected_ends_at: IsoDateTime2.optional().describe(
    "Optional: the end of the term you read (subscription.ends_at from get_port). When the term already moved (the auto-renew ran), the renewal is refused with conflict (409) and nothing is charged"
  ),
  ...ConfirmFields
});
var SetAutoRenewInput = z25.object({
  port_id: idSchema2("prt"),
  enabled: z25.boolean().describe(
    "true = renew from the wallet before the term ends; false = the port ends at the end of its term"
  ),
  ...ConfirmFields
});
var SetRotationScheduleInput = z25.object({
  port_id: idSchema2("prt"),
  interval_s: z25.number().int().refine((v) => v === 0 || v >= ROTATION_INTERVAL_MIN_S && v <= ROTATION_INTERVAL_MAX_S, {
    message: `interval_s must be 0 (sticky) or ${ROTATION_INTERVAL_MIN_S}..${ROTATION_INTERVAL_MAX_S}`
  }).describe(
    "0 = sticky (no scheduled rotation), otherwise seconds between rotations (60..86400)"
  ),
  ...ConfirmFields
});
var ReceiptIdInput = z25.object({
  receipt_id: idSchema2("rot").describe("Rotation record id (equals the rotation id, rot_...)")
});
var GetUsageInput = z25.object({
  port_id: idSchema2("prt"),
  from: IsoDateTime2.optional().describe("ISO 8601 UTC, default: API default window"),
  to: IsoDateTime2.optional(),
  granularity: UsageGranularity2.optional().describe("minute | hour | day (default hour)")
});
var EmptyInput = z25.object({});
var MOBILE_COUNTRIES_TEXT = TRAFFIC_MOBILE_COUNTRIES.map((c) => c === "GE" ? "GE = Georgia (country)" : c).join(", ");
var TrafficPoolField = z25.enum(["mobile", "residential", "best"]).describe(`mobile = 4G/5G carrier modems (${MOBILE_COUNTRIES_TEXT}); residential = opt-in peer devices in the countries list_countries reports online now; best = whichever is available`);
var TrafficCountryField = z25.string().regex(/^([a-z]{2}|any)$/i).describe('ISO-3166 alpha-2 (e.g. "GB") or "any"; see list_countries for what is online now');
var TrafficRotationField = z25.enum(["auto5", "auto10", "auto20", "auto60", "ondemand", "sticky"]).describe("auto5|auto10|auto20|auto60 = new IP every N minutes; ondemand = new IP on every connection; sticky = keep the same device for the session (the carrier may still change its IP)");
var BuildProxyUrlInput = z25.object({
  pool: TrafficPoolField,
  country: TrafficCountryField,
  rotation: TrafficRotationField,
  session: z25.string().regex(/^[a-z0-9_]{1,64}$/).optional().describe("Session name, a-z 0-9 _ only. Optional: a stable one is derived for sticky."),
  protocol: z25.enum(["http", "socks5"]).optional().describe("Default http"),
  reveal_password: z25.boolean().optional().describe("Default false: the URL comes back with the password masked. Set true only when the user needs the working URL.")
});
var TestConnectionInput = z25.object({
  pool: TrafficPoolField.default("best").describe(`${TrafficPoolField.description ?? ""}. Default best`),
  country: TrafficCountryField.default("any").describe('ISO-3166 alpha-2 (e.g. "GB") or "any". Default any; see list_countries for what is online now'),
  rotation: TrafficRotationField
});
var BuyTrafficInput = z25.object({
  gb: z25.number().int().min(1).max(1e3).optional().describe("Whole GB to add to the balance. Omit when trial is true."),
  trial: z25.boolean().optional().describe("Buy the one-off trial instead (once per customer; get_pricing, field traffic.trial, gives its GB and price)."),
  accept_terms: z25.boolean().optional().describe(
    "Must be exactly true: the user accepts the terms (https://portproof.org/legal/terms), the acceptable-use policy (https://portproof.org/legal/aup) and the immediate start of the service. Ask the user; the API refuses a purchase without it."
  ),
  ...ConfirmFields
});
var ACCOUNT_TERMS_SENTENCE = CreateAccountRequest.shape.accept_terms.description ?? "";
var CreateAccountInput = z25.object({
  accept_terms: z25.boolean().optional().describe(`${ACCOUNT_TERMS_SENTENCE} Ask the account holder; the terms are at https://portproof.org/legal/terms.`),
  new_account: z25.boolean().optional().describe("Must be true to make another account while this server already has an API key; omit it otherwise."),
  confirm: ConfirmFields.confirm,
  idempotency_key: IdempotencyKey.describe(
    "Caller-chosen unique key (e.g. a UUID), required like on every tool that changes something. The API keeps no replay for account creation: a second call makes a second, empty account."
  )
});
var CreateTopupInput = z25.object({
  amount_cents: z25.number().int().min(TOPUP_MIN_CENTS).max(TOPUP_MAX_CENTS).describe(`Euro cents to add to the wallet, ${TOPUP_MIN_CENTS} to ${TOPUP_MAX_CENTS}; after insufficient_funds, at least its shortfall_cents.`),
  payment_method: z25.enum(TopupPaymentMethod.options).optional().describe("A payment method usable now. When it is missing or not usable now, the tool opens nothing and answers with the methods usable now."),
  ...ConfirmFields
});
var PaymentIdInput = z25.object({
  payment_id: idSchema2("pay").describe("payment_id from create_topup (pay_...)")
});
var TicketId = idSchema2("tkt").describe("Ticket id from create_ticket or list_tickets (tkt_...)");
var TicketText = z25.string().trim().min(1).max(SUPPORT_LIMITS.message_chars).describe(`1 to ${SUPPORT_LIMITS.message_chars} characters. Never paste passwords, API keys or proxy credentials: secret-shaped text is stored as ${SUPPORT_SECRET_MASK}.`);
var TicketMessageKey = z25.string().min(1).max(100).regex(/^[A-Za-z0-9._:-]+$/, "letters, digits and . _ : - only").describe("Caller-chosen unique key such as a UUID (letters, digits and . _ : -, at most 100), sent as client_message_id: the same key with the same text returns the stored message instead of a second one; the same key with another text is message_id_conflict.");
var TicketRef = z25.string().refine((v) => SUPPORT_REF_PREFIXES.some((prefix) => isId(v, prefix)), { message: "expected an ord_, pay_, prt_ or key_ id" });
var CreateTicketInput = z25.object({
  topic: z25.enum(SUPPORT_TOPICS).describe("payment = payment or invoice; delivery = delivery or connection problem; port = a private port; other = something else"),
  subject: z25.string().trim().min(1).max(SUPPORT_LIMITS.subject_chars).optional().describe("Short title; defaults to the start of the text."),
  text: TicketText,
  refs: z25.array(TicketRef).max(SUPPORT_LIMITS.refs).optional().describe("Ids of this account the problem is about: order (ord_), payment (pay_), port (prt_) or API key (key_)."),
  confirm: ConfirmFields.confirm,
  idempotency_key: TicketMessageKey
});
var ListTicketsInput = z25.object({
  status: z25.enum(SUPPORT_TICKET_STATUSES).optional().describe("open = waiting for our answer; waiting_customer = we answered; solved"),
  limit: z25.number().int().min(1).max(200).optional().describe("Page size, default 50"),
  cursor: z25.string().min(1).max(512).optional().describe("next_cursor from the previous page")
});
var GetTicketInput = z25.object({
  ticket_id: TicketId,
  after: idSchema2("tkm").optional().describe("Id of the last message you have (tkm_...): only later ones are returned"),
  limit: z25.number().int().min(1).max(200).optional().describe("Messages per page, default 50")
});
var ReplyTicketInput = z25.object({
  ticket_id: TicketId,
  text: TicketText,
  confirm: ConfirmFields.confirm,
  idempotency_key: TicketMessageKey
});
var PortSummary = z25.object({
  id: idSchema2("prt"),
  label: z25.string(),
  network: PortNetwork2,
  state: z25.string(),
  site_code: z25.string().optional(),
  country: z25.string(),
  carrier: z25.string(),
  ip_stack: z25.string(),
  egress_v4: z25.string().nullable(),
  egress_v6_prefix: z25.string().nullable(),
  rotation_interval_s: z25.number().int(),
  last_rotation_at: z25.string().nullable(),
  usage_today_bytes: z25.number().int().nullable(),
  daily_cap_bytes: z25.number().int().nullable(),
  uptime_30d_pct: z25.number().nullable(),
  subscription_ends_at: z25.string().nullable(),
  auto_renew: z25.boolean().nullable(),
  operator: z25.enum(["owned", "partner"]),
  evidence: z25.enum(["signed", "observed"]),
  attestation: z25.enum(["signed", "observed"])
});

function jsonResult(payload) {
  return { content: [{ type: "text", text: JSON.stringify(payload) }] };
}
function errorResult(body) {
  return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: body }) }] };
}
function localError(code, title, detail) {
  return errorResult(ApiProblemError.local(code, title, detail).body);
}
function errorFromUnknown(err) {
  if (err instanceof ApiProblemError) return errorResult(err.body);
  const message = err instanceof Error ? err.message : String(err);
  return localError("unexpected_response", "Tool failed", message);
}

function checkConfirmation(args, action) {
  if (args.confirm !== true) {
    return localError(
      "confirmation_required",
      `Refused: ${action} needs confirm: true`,
      `${action} changes the account (money or live proxy state). Ask the user, then call again with confirm: true and an idempotency_key.`
    );
  }
  const key = IdempotencyKey.safeParse(args.idempotency_key);
  if (!key.success) {
    return localError(
      "idempotency_key_required",
      `Refused: ${action} needs an idempotency_key`,
      "Pass a caller-chosen unique string (1..255 printable ASCII chars, e.g. a UUID). Reuse the same key only to retry the identical request."
    );
  }
  return null;
}

function defineTool(def) {
  return def;
}
var READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
};
var MUTATING = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
};

var TOPUP_METHODS = TopupPaymentMethod.options;
var createAccount = defineTool({
  name: "create_account",
  title: "Create an account",
  description: "Create a Portproof account without email or password and get its first API key (POST /v1/accounts). Requires confirm: true, accept_terms: true and an idempotency_key; refused otherwise. Accepting the terms stays with a person: set accept_terms only when the account holder has accepted the terms of service, never on your own. The answer holds api_key, shown once: it holds every scope and is the only credential of the account. Tell the user to store it at once as PORTPROOF_API_KEY in this server's configuration; this server uses it for every later call until it stops. Refused (api_key_already_set) when this server already has a key, unless new_account is true. The API keeps no replay for this call: calling again makes a second, empty account. Until a first payment has succeeded the account can only pay and look around (create_topup, get_payment, get_wallet); other calls answer account_not_activated. No API key needed.",
  inputSchema: CreateAccountInput,
  annotations: { ...MUTATING, idempotentHint: false },
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "create_account");
    if (refusal) return refusal;
    if (args.accept_terms !== true) {
      return localError(
        "terms_acceptance_required",
        "Refused: create_account needs accept_terms: true",
        "Ask the account holder to accept the terms of service (https://portproof.org/legal/terms), then call again with accept_terms: true."
      );
    }
    if (ctx.api.hasApiKey && args.new_account !== true) {
      return localError(
        "api_key_already_set",
        "Refused: this server already has an API key",
        "Use the account of that key (create_topup adds funds). To make a separate new account anyway, ask the user and call again with new_account: true; its key then replaces the current one until this server stops."
      );
    }
    const out = await ctx.api.createAccount({ accept_terms: true, client: USER_AGENT });
    ctx.api.useApiKey(out.api_key);
    return jsonResult({
      api_key: out.api_key,
      store_as: "PORTPROOF_API_KEY",
      customer_id: out.customer.id,
      project_id: out.project_id,
      key: out.key,
      start: out.start,
      note: "api_key is shown once and cannot be read again: the user stores it now as PORTPROOF_API_KEY in this MCP server's configuration or a secret store. This server uses it until it stops. Without a recovery email a lost key is a lost balance. Next: create_topup (a person opens the payment link and pays), then get_payment until status is succeeded."
    });
  }
});
var createTopup = defineTool({
  name: "create_topup",
  title: "Top up the wallet",
  description: "Open a wallet top-up (POST /v1/wallet/topup) and return its payment link (redirect_url) and payment_id. This server cannot pay: a person opens redirect_url once and pays by card or crypto; then poll get_payment with payment_id until status is succeeded, and the wallet credit is there for buy_traffic. Requires confirm: true and an idempotency_key; refused otherwise. The same idempotency_key with the same amount and method returns the same top-up and link (no second payment page); a refusal is not kept under the key. When payment_method is missing or not usable now, nothing is opened and the answer lists the methods usable now. After insufficient_funds, top up at least its shortfall_cents. Needs an API key with ports:write.",
  inputSchema: CreateTopupInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "create_topup");
    if (refusal) return refusal;
    const { methods, kinds } = await ctx.api.getCheckoutMethods();
    const usable = methods.filter((m) => TOPUP_METHODS.includes(m));
    if (args.payment_method === void 0 || !usable.includes(args.payment_method)) {
      const named = usable.map((m) => kinds[m] ? `${m} (${kinds[m]})` : m);
      return localError(
        "validation_failed",
        "Choose a payment method usable now",
        usable.length > 0 ? `payment_method must be one of: ${named.join(", ")}. Nothing was opened.` : "No top-up payment method is usable right now. Nothing was opened."
      );
    }
    const out = await ctx.api.createTopup(
      { amount_cents: args.amount_cents, payment_method: args.payment_method },
      args.idempotency_key
    );
    const payTo = out.method === "bank_transfer" ? { bank: out.bank } : { redirect_url: out.redirect_url };
    return jsonResult({
      payment_id: out.topup.id,
      status: out.topup.status,
      amount_cents: out.topup.amount_cents,
      currency: out.topup.currency,
      method: out.method,
      ...payTo,
      note: "A person pays this once: give the user redirect_url to open (or the bank details); this server cannot pay it. Then call get_payment with payment_id until status is succeeded; failed is not final (a card refused on the page may still be paid there), so keep polling; expired means the page closed unpaid, so top up again with a new idempotency_key."
    });
  }
});
var getPayment = defineTool({
  name: "get_payment",
  title: "Get a payment",
  description: "One payment of the account by id (GET /v1/payments/{id}), such as payment_id from create_topup: kind, status (pending, succeeded, failed, refunded or expired), amount_cents, currency, method, redirect_url while it is pending, order_id, created_at, confirmed_at, refused_tries (card tries refused on the payment page, 0 when none; counted since the field was added) and last_refused_at (the latest of them, or null). Poll it a few seconds apart after the person opens the payment link. Needs an API key with billing:read.",
  inputSchema: PaymentIdInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => jsonResult(await ctx.api.getPayment(args.payment_id))
});
var getWallet = defineTool({
  name: "get_wallet",
  title: "Get the wallet",
  description: "The wallet of the account (GET /v1/wallet): balance_cents (account credit in euros, separate from the GB balance; buy_traffic, buy_port and renew_port pay from it), cap_cents and the latest ledger entries. Needs an API key with billing:read.",
  inputSchema: EmptyInput,
  annotations: READ_ONLY,
  run: async (_args, ctx) => jsonResult(await ctx.api.getWallet())
});

var TOOL_NAMES = [
  "get_pricing",
  "search_inventory",
  "quote",
  "buy_port",
  "list_ports",
  "get_port",
  "rotate",
  "set_rotation_schedule",
  "renew_port",
  "set_auto_renew",
  "get_passport",
  "get_receipt",
  "get_usage",
  "get_status",
  "get_traffic",
  "list_countries",
  "build_proxy_url",
  "buy_traffic",
  "test_connection",
  "create_account",
  "create_topup",
  "get_payment",
  "get_wallet",
  "create_ticket",
  "list_tickets",
  "get_ticket",
  "reply_ticket"
];

var regionNames = new Intl.DisplayNames(["en"], { type: "region" });
function countryName(code) {
  const cc = code.toUpperCase();
  if (cc === "GE") return "Georgia (country)";
  try {
    const name = regionNames.of(cc);
    if (name === void 0 || name === cc || /^unknown/i.test(name)) return cc;
    return name;
  } catch {
    return cc;
  }
}
function networkOf(port) {
  if (port.network !== void 0) return port.network;
  if (port.evidence === "observed") return "partner";
  return "own";
}
function neutralPortLabel(port) {
  const parts = [countryName(port.country)];
  if (port.carrierName) parts.push(port.carrierName);
  parts.push(port.id);
  return parts.join(" \xB7 ");
}
function urlHost(host) {
  if (host.includes(":") && !host.startsWith("[")) return `[${host}]`;
  return host;
}
function proxyUrl(scheme, credential) {
  const auth = `${encodeURIComponent(credential.username)}:${encodeURIComponent(credential.password)}`;
  return `${scheme}://${auth}@${urlHost(credential.host)}:${credential.port}`;
}
function proxyUrls(port) {
  const credentials = port.credentials;
  if (!credentials) return null;
  const shared = { username: credentials.username, password: credentials.password };
  const http = credentials.http ?? {
    host: port.listeners.host,
    port: port.listeners.http_port,
    ...shared
  };
  const socks5 = credentials.socks5 ?? {
    host: port.listeners.host,
    port: port.listeners.socks_port,
    ...shared
  };
  return { http: proxyUrl("http", http), socks5: proxyUrl("socks5", socks5) };
}
function carrierView(carrier, network) {
  if (network === "own") return carrier;
  const { mcc_mnc: _placeholder, ...rest } = carrier;
  return rest;
}
function portView(port) {
  const { site_code: siteCode, usage_today: usageToday, carrier, ...rest } = port;
  const network = networkOf(port);
  const label = neutralPortLabel({ id: port.id, country: port.country, carrierName: carrier.name });
  const view = { label, ...rest, carrier: carrierView(carrier, network), network };
  if (network === "own") {
    view.site_code = siteCode;
    view.usage_today = usageToday;
  }
  return view;
}
function summarisePort(port) {
  const network = networkOf(port);
  const summary = {
    id: port.id,
    label: neutralPortLabel({ id: port.id, country: port.country, carrierName: port.carrier.name }),
    network,
    state: port.state,
    country: port.country,
    carrier: port.carrier.name,
    ip_stack: port.carrier.ip_stack,
    egress_v4: port.egress_v4,
    egress_v6_prefix: port.egress_v6_prefix,
    rotation_interval_s: port.rotation_interval_s,
    last_rotation_at: port.last_rotation_at,
    usage_today_bytes: network === "own" ? port.usage_today.bytes : null,
    daily_cap_bytes: network === "own" ? port.usage_today.cap_bytes : null,
    uptime_30d_pct: port.uptime_30d_pct,
    subscription_ends_at: port.subscription?.ends_at ?? null,
    auto_renew: port.subscription?.auto_renew ?? null,
    operator: port.operator,
    evidence: port.evidence,
    attestation: port.attestation
  };
  if (network === "own") summary.site_code = port.site_code;
  return summary;
}
function passportView(passport) {
  const {
    site_code: siteCode,
    usage: usage2,
    sessions,
    sim_contract_class: simClass,
    ip_shared_with_own_ports: sharedWithOwn,
    carrier,
    ...rest
  } = passport;
  const network = networkOf(passport);
  const label = neutralPortLabel({
    id: passport.port_id,
    country: passport.country,
    carrierName: carrier.name
  });
  const view = { label, ...rest, carrier: carrierView(carrier, network), network };
  if (network === "own") {
    view.site_code = siteCode;
    view.usage = usage2;
    view.sessions = sessions;
    view.sim_contract_class = simClass;
    view.ip_shared_with_own_ports = sharedWithOwn;
  }
  return view;
}

var getPassport = defineTool({
  name: "get_passport",
  title: "Get port details",
  description: "Port details (API object: passport): label (country, carrier, port id), network (own = Own network, partner = Partner network), carrier, egress IPs, geo consensus, reputation, rotation and uptime statistics, throughput and exclusivity. Own network ports add the SIM contract class, usage against the daily cap and concurrent sessions (proof the port is not shared); a Partner network port has none of these, because nothing of ours runs on its device. Credentials are never included.",
  inputSchema: PortIdInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => jsonResult(passportView(await ctx.api.getPassport(args.port_id)))
});
async function verifySignature(receipt, ctx) {
  try {
    const { keys } = await ctx.api.getWellKnownKeys();
    const v = verifyReceiptWithKeys(receipt, keys);
    return {
      verified: v.ok,
      key_id: v.key_id,
      reason: v.reason,
      keys_url: ctx.api.wellKnownKeysUrl
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      verified: null,
      key_id: null,
      reason: `keys_unavailable: ${detail}`,
      keys_url: ctx.api.wellKnownKeysUrl
    };
  }
}
var getReceipt = defineTool({
  name: "get_receipt",
  title: "Get rotation record",
  description: "Fetch one rotation record from the rotation log by id (rot_...): old/new IPs, whether the IP actually changed, attempts, timing, carrier, geo and reputation snapshot, plus the Ed25519 signature. Records of Own network ports (evidence: signed) are signed on the device; records of Partner network ports (evidence: observed) are recorded by our monitoring and signed by the control plane key cp-2026. The server also verifies the signature against the published keys and reports the result.",
  inputSchema: ReceiptIdInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const receipt = await ctx.api.getReceipt(args.receipt_id);
    const signature = await verifySignature(receipt, ctx);
    return jsonResult({ receipt, signature });
  }
});

var PRICE_TABLE_SKUS = new Set(SkuSchema.options);
function isPriceTableSku(sku) {
  return PRICE_TABLE_SKUS.has(sku);
}
async function findCatalogueListing(sku, ctx) {
  const pricing = await ctx.api.getPricing();
  return pricing.skus.find((row) => row.sku === sku && row.buy_via === "cart") ?? null;
}
function shopAnswer(listing, requestedTerm, ctx) {
  const shopPath = `/shop/${encodeURIComponent(listing.sku)}`;
  const shopUrl = ctx.api.shopOrigin === null ? null : `${ctx.api.shopOrigin}${shopPath}`;
  const steps = [
    "This port is bought in the Portproof web shop, not through buy_port: open shop_url, add it to the cart and check out.",
    "Delivery follows confirmed payment and current product availability."
  ];
  if (listing.term !== requestedTerm) {
    steps.push(
      `This SKU is the ${listing.term} term; get_pricing lists the SKUs of the other terms.`
    );
  }
  return {
    buy_via: "cart",
    sku: listing.sku,
    term: listing.term,
    price_cents: listing.price_cents,
    currency: listing.currency,
    shop_path: shopPath,
    shop_url: shopUrl,
    next_step: steps.join(" ")
  };
}
var NOT_ON_SALE_DETAIL = "This SKU is not on sale for your organisation right now. get_pricing (field skus) lists what can be bought.";
function notOnSale() {
  return localError("not_on_sale", "Not on sale", NOT_ON_SALE_DETAIL);
}

async function costOf(port, input, ctx) {
  if (port.subscription) {
    return {
      cost_cents: port.subscription.price_cents,
      currency: port.subscription.currency,
      cost_source: "subscription"
    };
  }
  try {
    const q = await ctx.api.postQuote({ sku: input.sku, term: input.term, quantity: 1 });
    return { cost_cents: q.total_cents, currency: q.currency, cost_source: "quote" };
  } catch {
    return { cost_cents: null, currency: null, cost_source: "unknown" };
  }
}
async function answerCatalogueBuy(args, ctx) {
  const listing = await findCatalogueListing(args.sku, ctx);
  if (listing === null) return notOnSale();
  return jsonResult({ purchased: false, charged: false, ...shopAnswer(listing, args.term, ctx) });
}
var buyPort = defineTool({
  name: "buy_port",
  title: "Buy a port",
  description: 'Private mobile ports (dedicated mobile ports): rent one port, a mobile device reserved for your organisation for the chosen term, by SKU and term; check get_pricing first (buy_via says how each SKU is bought). A port is separate from the shared GB balance: for proxy traffic by the GB use buy_traffic instead. CHARGES MONEY: requires confirm: true and an idempotency_key; refused otherwise. Fails with no_inventory (409) when the SKU is sold out. Returns the Port with credentials and cost_cents, paid from the wallet. Partner network SKUs (buy_via "cart" in get_pricing) are bought in the web shop: for them nothing is charged and the answer is purchased: false with shop_url, or not_on_sale when they are not on sale for your organisation.',
  inputSchema: BuyPortInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "buy_port");
    if (refusal) return refusal;
    if (!isPriceTableSku(args.sku)) return answerCatalogueBuy(args, ctx);
    const body = { sku: args.sku, term: args.term, quantity: 1 };
    if (args.carrier_id !== void 0) body.carrier_id = args.carrier_id;
    if (args.auto_renew !== void 0) body.auto_renew = args.auto_renew;
    const { data: port } = await ctx.api.createPort(body, args.idempotency_key);
    const cost = await costOf(port, args, ctx);
    return jsonResult({ ...cost, port: portView(port), proxy_urls: proxyUrls(port) });
  }
});
var listPorts = defineTool({
  name: "list_ports",
  title: "List ports",
  description: "List the ports owned by this API key as compact summaries: label (country, carrier, port id), network (own = Own network, partner = Partner network), state, egress IPs, rotation, usage, subscription end and auto_renew. No credentials: use get_port for those. Paginated: pass next_cursor as cursor to continue.",
  inputSchema: ListPortsInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const query = {};
    if (args.limit !== void 0) query.limit = args.limit;
    if (args.cursor !== void 0) query.cursor = args.cursor;
    const page = await ctx.api.listPorts(query);
    return jsonResult({ data: page.data.map(summarisePort), next_cursor: page.next_cursor });
  }
});
var getPort = defineTool({
  name: "get_port",
  title: "Get port",
  description: "Full detail for one port: label, network, state, carrier, listeners, credentials (only if you own it), allowlist, egress IPs, rotation settings, usage today, uptime and subscription. Partner network ports also carry credentials.http and credentials.socks5 (each with its own host, port, login and password), capabilities (controls the port supports), renewal (price_cents, ends_at, auto_renew, can_renew) and rotation_url: the Portproof link that rotates the IP when fetched (60 s cooldown). proxy_urls gives ready-to-use http and socks5 URLs, each built from its own credential set.",
  inputSchema: PortIdInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const port = await ctx.api.getPort(args.port_id);
    return jsonResult({ port: portView(port), proxy_urls: proxyUrls(port) });
  }
});
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function awaitRotation(portId, rotationId, startedAt, ctx) {
  const intervalMs = ctx.rotationPoll?.intervalMs ?? ROTATION_POLL_INTERVAL_MS;
  const deadline = startedAt + (ctx.rotationPoll?.totalWaitMs ?? ROTATION_TOTAL_WAIT_MS);
  while (Date.now() + intervalMs <= deadline) {
    await sleep(intervalMs);
    const status = await ctx.api.getRotationStatus(portId, rotationId);
    if (status.kind === "receipt") return status.receipt;
  }
  return null;
}
function rotationDone(receipt) {
  return jsonResult({
    status: "done",
    rotated: receipt.rotated,
    reason: receipt.reason,
    old_ip4: receipt.old_ip4,
    new_ip4: receipt.new_ip4,
    elapsed_ms: receipt.elapsed_ms,
    receipt
  });
}
var rotate = defineTool({
  name: "rotate",
  title: "Rotate IP",
  description: "Rotate IP: request a new egress IP for a port and wait (up to 180 s in all) for the rotation record, signed on the device for Own network ports (evidence: signed) or recorded by our monitoring for Partner network ports (evidence: observed). A rotation still running after the API's first answer is followed on its status link. Changes live proxy state: requires confirm: true and an idempotency_key; refused otherwise. Carriers sometimes return the same IP (rotated: false, reason carrier_sticky); a rotation record is written either way. 429 port_cooldown (with retry_after seconds) inside the 60 s cooldown. Included in the subscription: no charge.",
  inputSchema: RotateInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "rotate");
    if (refusal) return refusal;
    const startedAt = Date.now();
    const result = await ctx.api.rotatePort(args.port_id, args.idempotency_key);
    if (result.kind === "receipt") return rotationDone(result.receipt);
    const rotationId = result.pending.rotation_id;
    const receipt = await awaitRotation(args.port_id, rotationId, startedAt, ctx);
    if (receipt !== null) return rotationDone(receipt);
    return jsonResult({
      status: "pending",
      rotation_id: rotationId,
      port_id: args.port_id,
      detail: "The rotation is still running. Do not rotate again: read get_receipt with this rotation_id in a minute, or get_port for the new egress IP."
    });
  }
});
var setRotationSchedule = defineTool({
  name: "set_rotation_schedule",
  title: "Set rotation schedule",
  description: "Set the automatic rotation interval for a port: 0 = sticky (never rotate on a schedule), otherwise 60..86400 seconds. The schedule keeps running between API calls. When get_port shows capabilities.rotation_interval: false the port has no schedule control. A change the network has not confirmed yet answers conflict (409); try again later. Changes live proxy state: requires confirm: true and an idempotency_key; refused otherwise. No charge.",
  inputSchema: SetRotationScheduleInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "set_rotation_schedule");
    if (refusal) return refusal;
    const port = await ctx.api.setRotationSchedule(
      args.port_id,
      args.interval_s,
      args.idempotency_key
    );
    return jsonResult({
      port_id: port.id,
      rotation_interval_s: port.rotation_interval_s,
      sticky: port.rotation_interval_s === 0,
      sticky_until: port.sticky_until,
      port: summarisePort(port)
    });
  }
});
var renewPort = defineTool({
  name: "renew_port",
  title: "Renew a port",
  description: "Private mobile ports: renew one port for one more term now, paid from the wallet. Read get_port first: renewal.can_renew says whether it can be renewed now and renewal.price_cents what one more term costs; pass its subscription.ends_at as expected_ends_at so a term the auto-renew already extended is not bought twice (conflict, 409, nothing charged: read the port again, then use a new key). A Partner network port is renewed on the network first and ends_at is the end it confirmed; there is no grace period after a term ends. CHARGES MONEY: requires confirm: true and an idempotency_key; refused otherwise. Errors: insufficient_funds (402, nothing charged: the user tops up the wallet in the dashboard), conflict (409, for example while an earlier renewal is still being confirmed), supply_source_error (502, the renewal was refused and the charge refunded). A refusal (4xx) stays stored under its idempotency_key for 24 h: after a refusal, fix the cause (for example a wallet top-up) and renew with a new key. Returns ends_at and cost_cents.",
  inputSchema: RenewPortInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "renew_port");
    if (refusal) return refusal;
    const subscription = await ctx.api.renewPort(args.port_id, args.idempotency_key, args.expected_ends_at);
    return jsonResult({
      port_id: args.port_id,
      renewed: true,
      ends_at: subscription.ends_at,
      auto_renew: subscription.auto_renew,
      cost_cents: subscription.price_cents,
      currency: subscription.currency,
      subscription
    });
  }
});
var setAutoRenew = defineTool({
  name: "set_auto_renew",
  title: "Set auto-renew",
  description: "Private mobile ports: switch auto-renew of one port on or off. On: the port is renewed from the wallet shortly before its term ends (a short wallet means it ends). Off: the port ends at the end of its current term, with no refund. Changes the subscription: requires confirm: true and an idempotency_key; refused otherwise. No charge now.",
  inputSchema: SetAutoRenewInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "set_auto_renew");
    if (refusal) return refusal;
    const subscription = await ctx.api.setAutoRenew(
      args.port_id,
      args.enabled,
      args.idempotency_key
    );
    return jsonResult({
      port_id: args.port_id,
      auto_renew: subscription.auto_renew,
      ends_at: subscription.ends_at,
      subscription
    });
  }
});

var getPricing = defineTool({
  name: "get_pricing",
  title: "Get pricing",
  description: 'Public price table. Field traffic: shared proxy traffic by the GB (tier table with the per-GB price in cents by order size, package sizes, the one-off trial with its GB and price, validity days: 0 means GB never expire); buy it with buy_traffic. Field skus: private mobile ports (dedicated mobile ports, rented by term) with the price in cents for each term and its currency, supply (evidence signed = Own network, observed = Partner network), volume ladder, term ratios and, only while it is on sale, a port trial (field trial). currency_note says which prices are not in EUR and how VAT applies. Each SKU says how it is bought (buy_via): "ports" SKUs work with quote and buy_port; "cart" SKUs are Partner network ports, one SKU per term, sold only through the web shop (quote and buy_port answer them with the shop link). Partner network ports are listed only while they are on sale for your organisation, so the list can differ with and without an API key. No API key needed. Prices are quotes only; nothing is charged. Quote the numbers this tool returns, never remembered ones.',
  inputSchema: EmptyInput,
  annotations: READ_ONLY,
  run: async (_args, ctx) => jsonResult(await ctx.api.getPricing())
});
var searchInventory = defineTool({
  name: "search_inventory",
  title: "Search inventory",
  description: "Private mobile ports (dedicated mobile ports): available Own network ports per country / site / carrier, with the number available and whether new ports are wait-listed. Use the returned carrier_id to pin a carrier in buy_port. Partner network ports are not listed here: get_pricing lists the ones on sale for you, and no stock count is published for them (a listed SKU can be ordered; the web shop checks the real stock before payment). No API key needed.",
  inputSchema: SearchInventoryInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const query = {};
    if (args.country !== void 0) query.country = args.country;
    if (args.carrier !== void 0) query.carrier = args.carrier;
    return jsonResult(await ctx.api.getInventory(query));
  }
});
var quote = defineTool({
  name: "quote",
  title: "Quote a purchase",
  description: 'Price a purchase before buying: unit price, volume discount and total in cents for a SKU, term (monthly | weekly | daily) and quantity. For a Partner network SKU (buy_via "cart") the answer is its listed price per port and the web shop link, where the cart shows the total; not_on_sale when it is not on sale for your organisation. Read-only, nothing is charged.',
  inputSchema: QuoteInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    if (!isPriceTableSku(args.sku)) {
      const listing = await findCatalogueListing(args.sku, ctx);
      if (listing === null) return notOnSale();
      return jsonResult({
        ...shopAnswer(listing, args.term, ctx),
        quantity: args.quantity,
        charged: false
      });
    }
    const q = await ctx.api.postQuote({ sku: args.sku, term: args.term, quantity: args.quantity });
    return jsonResult({
      ...q,
      sku: args.sku,
      term: args.term,
      quantity: args.quantity,
      charged: false
    });
  }
});

var getStatus = defineTool({
  name: "get_status",
  title: "Get platform status",
  description: "Public status page data: platform state, per-site uptime and live port counts, per-carrier uptime / first-attempt rotation success / p50 rotation time / published rotation floor, public incidents from the last 30 days and support response time. No API key needed.",
  inputSchema: EmptyInput,
  annotations: READ_ONLY,
  run: async (_args, ctx) => jsonResult(await ctx.api.getStatus())
});

var NO_SECRETS = `Never paste passwords, API keys or proxy credentials: secret-shaped text is stored as ${SUPPORT_SECRET_MASK}.`;
var REPLAY = "Requires confirm: true and an idempotency_key, refused otherwise; the key is sent as client_message_id, so the same key with the same text returns the stored message instead of a second one.";
var UNAVAILABLE = "Support tickets may be unavailable: then not_found.";
var createTicket = defineTool({
  name: "create_ticket",
  title: "Open a support ticket",
  description: `Open a support ticket (POST /v1/support/tickets) when something still fails after paying, instead of retrying calls blindly: say what you did, what you expected and the error code you got, and pass the ids involved as refs. We answer within one business day, in the ticket: read the answer with get_ticket. The answer holds the ticket (id, number such as T-0001, status) and its first message. ${REPLAY} ${NO_SECRETS} Per account: ${SUPPORT_LIMITS.new_tickets_per_day} new tickets a day and ${SUPPORT_LIMITS.messages_per_hour} messages an hour (rate_limited), ${SUPPORT_LIMITS.open_tickets} tickets that are not solved (conflict). ${UNAVAILABLE} Needs an API key with support:write; until a first payment has succeeded the account gets account_not_activated, and a key made without the support scopes gets insufficient_scope.`,
  inputSchema: CreateTicketInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "create_ticket");
    if (refusal) return refusal;
    return jsonResult(
      await ctx.api.createTicket({
        topic: args.topic,
        subject: args.subject,
        text: args.text,
        refs: args.refs,
        client_message_id: args.idempotency_key
      })
    );
  }
});
var listTickets = defineTool({
  name: "list_tickets",
  title: "List support tickets",
  description: `The account's support tickets, newest activity first (GET /v1/support/tickets): id, number, subject, topic, status (open = waiting for our answer, waiting_customer = we answered, solved), unread (a reply not read yet), refs, created_at, last_message_at and solved_at; next_cursor for the next page. ${UNAVAILABLE} Needs an API key with support:read.`,
  inputSchema: ListTicketsInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => jsonResult(await ctx.api.listTickets(args))
});
var getTicket = defineTool({
  name: "get_ticket",
  title: "Read a support ticket",
  description: `One support ticket and its thread, oldest first (GET /v1/support/tickets/{id} and its messages): ticket, messages (author, text, secret_hidden, and event rows for status changes) and has_more. Pass after (the id of the last message you have) to read only newer ones. Reading here does not clear the unread mark. ${UNAVAILABLE} Needs an API key with support:read.`,
  inputSchema: GetTicketInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const [found, thread] = await Promise.all([
      ctx.api.getTicket(args.ticket_id),
      ctx.api.listTicketMessages(args.ticket_id, { after: args.after, limit: args.limit })
    ]);
    return jsonResult({ ticket: found.ticket, messages: thread.data, has_more: thread.has_more });
  }
});
var replyTicket = defineTool({
  name: "reply_ticket",
  title: "Write in a support ticket",
  description: `Write in one of the account's support tickets (POST /v1/support/tickets/{id}/messages), to answer our question or add what changed; a solved ticket opens again. The answer holds the ticket and the stored message. ${REPLAY} ${NO_SECRETS} Per account: ${SUPPORT_LIMITS.messages_per_hour} messages an hour (rate_limited). ${UNAVAILABLE} Needs an API key with support:write.`,
  inputSchema: ReplyTicketInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "reply_ticket");
    if (refusal) return refusal;
    return jsonResult(await ctx.api.replyTicket(args.ticket_id, { text: args.text, client_message_id: args.idempotency_key }));
  }
});

var MASK = "********";
var getTraffic = defineTool({
  name: "get_traffic",
  title: "Get the traffic balance",
  description: "Proxy traffic balance of the organisation: GB total / used / left, expiry, whether the key is enabled, daily usage and the purchase limits (validity days, whether the trial is still available). Connection details (host, ports, username base) are included when the API key holds ports:write (credentials is null otherwise); the password is masked here, use build_proxy_url with reveal_password: true when the user needs a working URL. Usage is synced every 5 minutes.",
  inputSchema: EmptyInput,
  annotations: READ_ONLY,
  run: async (_args, ctx) => {
    const t = await ctx.api.getTraffic();
    return jsonResult({ ...t, credentials: t.credentials ? { ...t.credentials, password: MASK } : null });
  }
});
var listCountries = defineTool({
  name: "list_countries",
  title: "List countries online now",
  description: `Countries with devices online now, per pool: mobile (4G/5G carrier modems, only in ${MOBILE_COUNTRIES_TEXT}) and residential (opt-in peer devices), with totals. Coverage changes through the day: quote the numbers this tool returns and never an older or rounded count. Counts only; exit addresses are never listed. Empty lists mean the numbers are not available right now. No API key needed.`,
  inputSchema: EmptyInput,
  annotations: READ_ONLY,
  run: async (_args, ctx) => jsonResult(await ctx.api.getTrafficCountries())
});
var buildProxyUrl = defineTool({
  name: "build_proxy_url",
  title: "Build a proxy URL",
  description: `Build the proxy username and URL for one connection: pool, country, rotation and an optional session name are encoded in the username (validated by the server: an ISO 3166-1 alpha-2 country or "any", and the mobile pool only in ${MOBILE_COUNTRIES_TEXT}). Returns host, port, username, the URL and curl / Python / Node / Playwright snippets. The password is masked unless reveal_password is true. A sticky session prefers the same device but does not reserve it, and the carrier may still change its IP; never promise a fixed IP. Needs a traffic balance (buy_traffic first) and an API key with ports:write.`,
  inputSchema: BuildProxyUrlInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const { reveal_password, ...body } = args;
    const built = await ctx.api.buildProxyUrl(body);
    if (reveal_password === true) return jsonResult({ ...built, password_revealed: true });
    const secret = /:([^:@/]+)@/.exec(built.url)?.[1];
    const variants = secret ? [secret, decodeURIComponent(secret)] : [];
    const mask = (text) => variants.reduce((t, v) => v ? t.split(v).join(MASK) : t, text);
    const snippets = Object.fromEntries(Object.entries(built.snippets).map(([k, v]) => [k, mask(v)]));
    return jsonResult({ ...built, url: built.url_masked, snippets, password_revealed: false });
  }
});
var buyTraffic = defineTool({
  name: "buy_traffic",
  title: "Buy proxy traffic",
  description: "Buy whole GB of shared proxy traffic (or the one-off trial; get_pricing, field traffic.trial, gives its GB and price) from the wallet balance. CHARGES MONEY: requires confirm: true, accept_terms: true (the user accepts the terms, the acceptable-use policy and the immediate start of the service; ask them) and an idempotency_key; refused otherwise. Needs an API key with ports:write. The server prices the order from the tier table (see get_pricing, field traffic); the GB are added to the same balance and credentials. Validity is what get_traffic reports: limits.validity_days 0 means GB never expire. Fails with insufficient_funds (402) when the wallet is too low: its shortfall_cents is what is missing and its next names the top-up, so open one with create_topup for at least that much and give the user the payment link (this server cannot pay it); trial_already_used (409), idempotency_conflict (409) when the idempotency_key was already used for a different purchase. A refused purchase stays stored under its idempotency_key for 24 h: after fixing the cause (for example a wallet top-up), buy with a new key. Returns the order with gb and cost_cents as the server recorded them.",
  inputSchema: BuyTrafficInput,
  annotations: MUTATING,
  run: async (args, ctx) => {
    const refusal = checkConfirmation(args, "buy_traffic");
    if (refusal) return refusal;
    if (args.accept_terms !== true) {
      return localError(
        "terms_acceptance_required",
        "Refused: buy_traffic needs accept_terms: true",
        "Ask the user to accept the terms (https://portproof.org/legal/terms), the acceptable-use policy (https://portproof.org/legal/aup) and the immediate start of the service, then call again with accept_terms: true."
      );
    }
    if (args.trial === true === (args.gb !== void 0)) {
      return localError("validation_failed", "Send either gb or trial: true", "gb is a whole number of GB (1 to 1000); trial: true buys the one-off trial instead (get_pricing, field traffic.trial, gives its GB and price).");
    }
    const out = await ctx.api.buyTraffic(args.trial === true ? { trial: true, accept_terms: true } : { gb: args.gb, accept_terms: true }, args.idempotency_key);
    const o = out.order;
    const gb = o.items.reduce((n, it) => n + it.quantity * trafficSnapshotGbPerUnit(it.sku_snapshot), 0);
    return jsonResult({
      order_id: o.id,
      order_number: o.number,
      status: o.status,
      gb,
      unit_cents: o.items[0]?.unit_cents ?? null,
      cost_cents: o.total_cents,
      vat_cents: o.vat_cents,
      currency: o.currency,
      payment_id: out.payment_id,
      note: "The balance updates within a few seconds of payment; call get_traffic to see it."
    });
  }
});
var testConnection = defineTool({
  name: "test_connection",
  title: "Test a proxy connection",
  description: "The API sends one request through the gateway with the given pool, country and rotation (rotation is required; pool defaults to best and country to any when omitted) and reports ok, the exit IP it saw, the latency and, on failure, the gateway error_code (for example no_exit_available, quota_reached, timeout). exit_country is only a country that was observed for the exit, never the requested one: when country_verified is false it is null, so do not tell the user the country was confirmed. Uses a few kilobytes of the balance; limited to 6 per minute; needs an API key with ports:write. With the development mock the result is simulated (simulated: true).",
  inputSchema: TestConnectionInput,
  annotations: { ...READ_ONLY, idempotentHint: false, openWorldHint: true },
  run: async (args, ctx) => {
    return jsonResult(await ctx.api.testConnection({ pool: args.pool, country: args.country, rotation: args.rotation }));
  }
});

var getUsage = defineTool({
  name: "get_usage",
  title: "Get usage",
  description: "Traffic for one port over a time window: bytes in/out, peak concurrent sessions, new connections and rotations per bucket, plus totals. Default granularity is hour; use day for long windows to keep the response small.",
  inputSchema: GetUsageInput,
  annotations: READ_ONLY,
  run: async (args, ctx) => {
    const query = {
      port_id: args.port_id
    };
    if (args.from !== void 0) query.from = args.from;
    if (args.to !== void 0) query.to = args.to;
    if (args.granularity !== void 0) query.granularity = args.granularity;
    const { data } = await ctx.api.getUsage(query);
    const totals = data.reduce(
      (acc, p) => ({
        bytes_in: acc.bytes_in + p.bytes_in,
        bytes_out: acc.bytes_out + p.bytes_out,
        conns_new: acc.conns_new + p.conns_new,
        rotations: acc.rotations + p.rotations,
        sessions_peak: Math.max(acc.sessions_peak, p.sessions_peak)
      }),
      { bytes_in: 0, bytes_out: 0, conns_new: 0, rotations: 0, sessions_peak: 0 }
    );
    return jsonResult({
      port_id: args.port_id,
      granularity: args.granularity ?? "hour",
      from: args.from ?? null,
      to: args.to ?? null,
      buckets: data.length,
      totals,
      data
    });
  }
});

async function runTool(def, args, ctx) {
  try {
    return await def.run(args, ctx);
  } catch (err) {
    return errorFromUnknown(err);
  }
}
var TOOLS = [
  getPricing,
  searchInventory,
  quote,
  buyPort,
  listPorts,
  getPort,
  rotate,
  setRotationSchedule,
  renewPort,
  setAutoRenew,
  getPassport,
  getReceipt,
  getUsage,
  getStatus,
  getTraffic,
  listCountries,
  buildProxyUrl,
  buyTraffic,
  testConnection,
  createAccount,
  createTopup,
  getPayment,
  getWallet,
  createTicket,
  listTickets,
  getTicket,
  replyTicket
];
var registered = new Set(TOOLS.map((t) => t.name));
for (const name of TOOL_NAMES) {
  if (!registered.has(name)) throw new Error(`tool registry is missing contract tool ${name}`);
}
if (registered.size !== TOOL_NAMES.length)
  throw new Error("tool registry has duplicate or extra tools");

var INSTRUCTIONS = [
  `Portproof sells proxy traffic by the GB: one prepaid GB balance per organisation, usable on two shared pools, mobile 4G/5G (carrier modems in ${MOBILE_COUNTRIES_TEXT}) and residential (opt-in peer devices; the countries online now come from list_countries, so never state a country count from memory). Pool, country, rotation (new IP every 5 / 10 / 20 / 60 minutes, on every connection, or a sticky session) and the session name are chosen in the proxy username, so one credential serves everything. Be precise: the pools are shared, a sticky session prefers the same device but does not reserve it, and the carrier may still change its IP; never call this traffic dedicated, private, static or unlimited, and never list pool exit addresses. Validity is what get_traffic reports: limits.validity_days 0 (and expires_at null) means GB never expire; a positive number is the days of validity every purchase guarantees for the whole balance.`,
  "Traffic tools: get_traffic (balance, expiry, limits), list_countries (devices online now per pool), build_proxy_url (username, URL and code snippets; the password stays masked unless reveal_password is true), test_connection (one request through the gateway: exit IP and latency; exit_country is normally null because the exit country is not checked; never report the requested country as the exit country), buy_traffic (wallet purchase of whole GB or the one-off trial; the tier prices and the trial's GB and price come from get_pricing, field traffic: quote those numbers, never remembered ones).",
  `Private mobile ports (dedicated mobile ports: one mobile device reserved for the organisation for a rental term, priced per device and term and separate from the shared GB balance; the device's mobile IP can change) are sold while the shop lists them: get_pricing (field skus) says what is on sale now and lists the SKUs the caller may buy, so check it rather than assuming ports can be bought; search_inventory and quote work without a key, and list_ports, get_port, rotate, set_rotation_schedule, renew_port, set_auto_renew, get_passport, get_receipt and get_usage work on the ports the organisation holds. Every port states its supply: "signed" evidence means Own network (each rotation record is signed on the device), "observed" evidence means Partner network (recorded by our monitoring and signed by the control plane key); never describe a Partner network port as signed on the device. Name a port by its label (country, carrier, port id) and say only "Partner network" about where a Partner network port runs.`,
  'Partner network ports are bought in the web shop, one SKU per term (buy_via "cart" in get_pricing): quote and buy_port answer them with shop_url and never charge. Their HTTP and SOCKS5 connections may differ in host, port, login and password: give the user proxy_urls from get_port, never a URL assembled from one set. rotation_url is the Portproof link that rotates the IP when fetched. They renew from the wallet: renewal in get_port says what one more term costs and whether it can be renewed now; auto-renew off means the port ends at the end of its term. GB never expire while validity_days is 0; port terms do end.',
  "Account and wallet tools: create_account makes an account without email and returns its API key once (the user stores it as PORTPROOF_API_KEY; this server uses it until it stops); create_topup opens a wallet top-up and returns its payment link and payment_id; get_payment reads a payment by id (poll it until status is succeeded); get_wallet reads the wallet balance and ledger. Paying needs a person once: they open the payment link and pay by card or crypto; this server cannot pay it.",
  "Support tickets: when something still fails after paying (a payment that does not settle, GB not delivered, a test that keeps failing), open a ticket with create_ticket instead of retrying calls blindly; we answer within one business day, in the ticket. get_ticket reads the answer, reply_ticket writes in the ticket, list_tickets lists them. Never put passwords, API keys or proxy credentials in a ticket.",
  "Read tools (get_pricing, search_inventory, quote, list_ports, get_port, get_passport, get_receipt, get_usage, get_status, get_traffic, list_countries, build_proxy_url, get_payment, get_wallet, list_tickets, get_ticket) are safe to call freely; test_connection uses a few kilobytes of the balance and is limited to 6 per minute.",
  "buy_traffic, buy_port and renew_port charge money, create_topup opens a payment, create_account makes an account, rotate and set_rotation_schedule change live proxy state, set_auto_renew changes the subscription and create_ticket and reply_ticket write to support: they are refused unless called with confirm: true and an idempotency_key. buy_traffic also needs accept_terms: true, which records that the user accepts the terms, the acceptable-use policy and the immediate start of the service; create_account needs accept_terms: true, set only when the account holder has accepted the terms of service. Accepting the terms stays with a person: ask the user before setting confirm: true or accept_terms: true, and reuse the same idempotency_key only to retry the identical request. buy_traffic, buy_port and renew_port pay from the wallet (account credit in euros, separate from the GB balance). This server can open a payment link but cannot pay: on insufficient_funds call create_topup for at least shortfall_cents (the error's next field names the top-up), give the user the link to pay, then poll get_payment; the user can also top up in the dashboard (https://portproof.org/app/wallet).",
  'Every response is compact JSON. Successful purchases include cost_cents. Errors are {"error": {code, status, title, detail}} using the API problem codes (insufficient_funds with shortfall_cents, account_not_activated, trial_already_used, traffic_not_purchased, no_inventory, use_cart, port_cooldown with retry_after, conflict, insufficient_scope, not_found, validation_failed, ...) plus local codes such as not_on_sale and api_key_already_set; next, when present, names the call to make next.',
  "get_pricing, search_inventory, quote, get_status, list_countries and create_account work without an API key; everything else needs PORTPROOF_API_KEY (or the key create_account returned). Key scopes are enforced: get_traffic, list_ports, get_port, get_passport, get_receipt and get_usage need ports:read (get_traffic shows connection details only with ports:write); build_proxy_url, test_connection, buy_traffic, buy_port, rotate, set_rotation_schedule, renew_port, set_auto_renew and create_topup need ports:write (rotate also needs ports:read to follow a rotation still pending); get_payment and get_wallet need billing:read; list_tickets and get_ticket need support:read; create_ticket and reply_ticket need support:write; the key from create_account holds every scope; a missing scope answers insufficient_scope."
].join(" ");
function createServer(ctx) {
  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: INSTRUCTIONS }
  );
  for (const def of TOOLS) {
    server.registerTool(
      def.name,
      {
        title: def.title,
        description: def.description,
        inputSchema: def.inputSchema,
        annotations: def.annotations
      },
      (args) => runTool(def, args, ctx)
    );
  }
  return server;
}

function usage() {
  return [
    `portproof-mcp ${SERVER_VERSION} - Portproof API as MCP tools over stdio`,
    "",
    "Environment:",
    "  PORTPROOF_API_KEY  customer API key (pk_live_...); optional for public tools",
    "  PORTPROOF_API_URL  API origin, default https://api.portproof.org (/v1 is appended)",
    "",
    `Tools: ${TOOL_NAMES.join(", ")}`
  ].join("\n");
}
async function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.error(usage());
    return;
  }
  if (argv.includes("--version") || argv.includes("-v")) {
    console.error(SERVER_VERSION);
    return;
  }
  const cfg = loadConfig();
  const api = new ApiClient({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey });
  const server = createServer({ api });
  await server.connect(new StdioServerTransport());
  console.error(
    `[portproof-mcp] ready on stdio: api=${cfg.baseUrl} key=${cfg.apiKey ? "set" : "missing (public tools only)"}`
  );
}
main(process.argv.slice(2)).catch((err) => {
  console.error("[portproof-mcp] fatal:", err instanceof Error ? err.stack ?? err.message : err);
  process.exit(1);
});
