# MP04.0 frontend integrity manifest

Baseline commit: c751213 on Ayan. SHA-256 is over exact working-tree bytes at audit time.

## Protected sources and hashes

| Relative path | SHA-256 |
|---|---|
| apps/web/src/app/router/AppRouter.tsx | 59890063EC7661248E9AA0C79E460CD36F0328997823C996BE0D3DBD5B35327C |
| apps/web/src/components/brand/CloudPilotLogo.tsx | D933CB0823C113315B2DEAC37B9425419C2FB0CB0654E715F76DF55500045A16 |
| apps/web/src/components/brand/logo.css | 2597166C33051575C8143EF47723F9A22620A55290DA92A9DA8820FB38BA244F |
| apps/web/src/components/brand/logoPaths.ts | 67134DE7B59CD7A83A191F6DC21F660D0C30F852B5DC2D557ECDDB2431689A02 |
| apps/web/src/components/workspace/CustomerShell.tsx | 07348723CDA591281552196A95A9382C66307B000DFBA1026617CA38F4AC9CFF |
| apps/web/src/components/workspace/PortalCharts.tsx | AD04BC504B0206F290C7C9DC9DE805BE38B2A6E579EE170D2ADC240FD9C80D05 |
| apps/web/src/components/workspace/PortalVisuals.tsx | 35EAFD89DB298CECF7CDF10647D665795B6044869BAB24EAF46DB929FE58CB9D |
| apps/web/src/components/workspace/usePortalMotion.ts | 5CDD837C912AFA76B1F078A31AA4240C84A5808AC9F6AE425B2CD23D878AA322 |
| apps/web/src/design-system/global.css | 2BF209E747F12172D9798736B6D33FD36A6608D21BC12472554F0D377823DC12 |
| apps/web/src/design-system/themes.css | 669FD1C77878BC301D354295F83D7F9DF7014C5D4251208FC83FAADD000EB0A6 |
| apps/web/src/design-system/tokens.css | 55DB9F6FCAD1927E041C174FFD1A44026B424598C985ABD870121DC797FA851C |
| apps/web/src/design-system/typography.css | 2FA6E9A3D60D6E7D606F2CBD0B8C63693D83C87EB725ACD16BDAC15C93444F45 |
| apps/web/src/features/customer-portal/pages/AccountPages.tsx | 329E002A6C034371A0BCF8F4AF82CB9D38C245F2551870E5355494EE42874090 |
| apps/web/src/features/customer-portal/pages/CatalogPages.tsx | D4CE74D7E1F4B9F7CCCEDD4F611A5608FCE4830876A8B9BE06D5987A082B86AA |
| apps/web/src/features/customer-portal/pages/FinancePages.tsx | 56A987EA10AE6BCEB74865E12ACC510AFB6CB1CF51320F92E72CB54641AD45BA |
| apps/web/src/features/customer-portal/pages/NegotiationPages.tsx | FDEEC4170DFB7542192DCF0EDA8098229C4D5E6DA0C6D7329EE95681A1EBE3F2 |
| apps/web/src/features/customer-portal/pages/OperationsPages.tsx | C26F34D309EC713C0577E42216ED3E5B2A7A8B5DD22726463A4682DC9703626C |
| apps/web/src/features/customer-portal/pages/OverviewPage.tsx | A5F21C7D1B73B8CE0B3F79E2BF23E11A5BC428E6B8DE3E7ACF18423918CDB59C |
| apps/web/src/features/customer-portal/pages/SetupPage.tsx | 15A925D949ECFB2C1C5AD83E902C4E82082F0CA904627360B8694DDB660D16C7 |
| apps/web/src/features/customer-portal/portal.css | DADD979D195ED88B17DDA475D3F530BE96CF88363BA3E9E5FD28E50A89F7B588 |
| apps/web/src/features/customer-portal/premium.css | 822244D78152DE30FAA452643C666F07B4A6636C725F6257C091C3B0261DB21A |
| apps/web/src/theme/app_colors.css | 66053F0A0AD07E28AB704893A9DC1304D677CEE82CDC8C51B8EC5378B3E6B40D |
| apps/web/src/theme/app_sizes.css | 9987B60DC294AA7A5DBBC71903D9F2A211981B301AFE4954A472F00E483DE5DB |
| apps/web/src/theme/app_theme.css | 4DCF512EB5420B67EEDF39E80AEE555865E803DD0CB34EFA12DCF31E367650D3 |

## Preservation contract

Protected CSS: design-system global.css, themes.css, tokens.css, typography.css; customer portal.css and premium.css; theme app_colors.css, app_sizes.css, app_theme.css; brand logo CSS/path files. Protected screen modules: all seven files under customer-portal/pages. Shared customer layout and animation sources: CustomerShell.tsx, PortalCharts.tsx, PortalVisuals.tsx, usePortalMotion.ts.

Responsive/theme behavior must retain existing shell breakpoints, theme toggle, light/dark CSS variables and GSAP motion. MP01 planning screenshots include C01 desktop/mobile/dark and screen batches; these are references, not automated assertions. No customer browser visual test is configured.

An approved integration-only TSX change must tie to a named contract defect, change only necessary payload/response/state/navigation logic, preserve markup/class names/layout, include focused tests and compare affected screen at desktop/tablet/mobile in light/dark. Any protected CSS/theme/asset/animation edit needs written exception, source reason and visual diff.
