# Phase 11 — Complete Entity Relationship Map (`bashundhara_demo_db`)

```mermaid
erDiagram
    META ||--o{ ORDERS : "scopes cycle_id"
    CUSTOMERS ||--o{ PROFILES : "has"
    CUSTOMERS ||--o{ ADDRESSES : "saves"
    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "logs"
    ORDERS ||--o{ PAYMENTS : "attempts"
    ORDERS ||--|| INVOICES : "generates"
    ORDERS ||--o{ MEASUREMENT_QUOTATIONS : "requests"
    ORDERS ||--o{ ASSIGNMENTS : "assigned via"
    EMPLOYEES ||--o{ ASSIGNMENTS : "executes"
    VARIANT_STOCK ||--o{ STOCK_MOVEMENTS : "tracks"
    ORDERS ||--o{ STOCK_MOVEMENTS : "triggers"
    FABRIC_STOCK ||--o{ FABRIC_MOVEMENTS : "tracks"
    ORDERS ||--o{ FABRIC_MOVEMENTS : "consumes"
    CUSTOM_PRODUCTS ||--o{ VARIANT_STOCK : "creates"
    PRODUCT_OVERRIDES }o--|| ORDERS : "overlays catalog"
    FABRIC_OVERRIDES }o--|| ORDERS : "overlays catalog"
    CUSTOM_PRODUCTS ||--o{ MEDIA_BLOBS : "attaches"
    CUSTOM_FABRICS ||--o{ MEDIA_BLOBS : "attaches"
    ORDERS ||--o{ NOTIFICATIONS : "emits"
    ORDERS ||--o{ ACTIVITY_LOGS : "records"

    META {
        string id PK "active_cycle"
        string cycle_id
        number expires_at_ms
        number reset_count
        string reset_reason
    }
    CUSTOMERS {
        string id PK
        string phone
        string name_bn
        boolean is_synthetic
    }
    ORDERS {
        string id PK
        string order_no UK
        string idempotency_key UK
        string customer_id FK
        string order_type "READYMADE|CUSTOM|MIXED"
        string status
        string payment_status
        number total_bdt
        number paid_bdt
        number due_bdt
        string assigned_employee_id FK
    }
    ORDER_ITEMS {
        string id PK
        string order_id FK
        string item_type
        string variant_id FK
        string fabric_variant_id FK
        number qty
        number line_total_bdt
        number required_yards
        boolean fabric_consumed
    }
    PAYMENTS {
        string id PK
        string tx_ref UK
        string idempotency_key UK
        string order_id FK
        string provider
        number amount_bdt
        string status
        boolean is_simulated
    }
    INVOICES {
        string id PK
        string invoice_no UK
        string order_id FK
        string notice_en "DEMO — NOT A REAL TRANSACTION"
    }
    VARIANT_STOCK {
        string id PK
        string product_id
        string sku
        number stock_qty
        number baseline_stock_qty
    }
    STOCK_MOVEMENTS {
        string id PK
        string variant_id FK
        string order_id FK
        string movement_type
        number qty_delta
    }
    FABRIC_STOCK {
        string id PK
        string fabric_id
        number stock_yards
        number baseline_stock_yards
    }
    FABRIC_MOVEMENTS {
        string id PK
        string fabric_variant_id FK
        string order_id FK
        string movement_type
        number yards_delta
    }
    EMPLOYEES {
        string id PK
        string name_bn
        string role
    }
    ASSIGNMENTS {
        string id PK
        string order_id FK
        string employee_id FK
        string status "assigned|in_progress|completed"
    }
    MEASUREMENT_QUOTATIONS {
        string id PK
        string order_id FK
        number estimated_price_bdt
        number approved_price_bdt
        string status
    }
```
