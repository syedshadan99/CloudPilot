/** The controlled backend calls from Module 4 of the architecture document. */
const CALLS = [
  'extract_requirements()',
  'get_available_vm_templates()',
  'calculate_base_price()',
  'get_negotiation_policy()',
  'generate_allowed_discount()',
  'check_resource_availability()',
  'create_draft_offer()',
  'request_customer_confirmation()',
  'create_order()',
  'request_vm_provisioning()',
]

const ROWS = Array.from({ length: 48 }, (_, row) => ({
  text: Array.from({ length: 12 }, (_, column) => CALLS[(row * 3 + column) % CALLS.length]).join('   '),
  shift: -((row * 97) % 260),
}))

/** Rules are always there, but the visitor only sees them where they look. */
export function RulesWall() {
  return (
    <div className="splash__rules">
      {ROWS.map((row, index) => (
        <div key={index} style={{ marginLeft: row.shift }}>
          {row.text}
        </div>
      ))}
    </div>
  )
}
