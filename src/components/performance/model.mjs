export const metrics = {
 'retention.current_members':['Members','Socios'], 'retention.previous_members':['Previous-month members','Socios del mes anterior'],
 'retention.retained':['Retained','Retenidos'], 'retention.new':['New','Nuevos'], 'retention.reactivated':['Reactivated','Reactivados'],
 'retention.not_renewed':['Not renewed','No renovados'], 'retention.inactive':['Inactive','Abandonados'],
 'retention.attending_paid':['Attending paid','Asisten con pago'], 'retention.attending_unpaid':['Attending unpaid','Asisten sin pago'],
 'retention.activity_pending':['Activity pending','Actividad pendiente'], 'retention.rate':['Retention %','Retención %'],
 'conversion.trial_classes_attended':['Trial classes attended','Clases de prueba asistidas'],
 'conversion.unique_trial_clients':['Trial clients','Clientes de prueba'], 'conversion.converted_clients':['Converted clients','Clientes convertidos'],
 'conversion.converted_members':['Converted to membership','Convertidos a membresía'], 'conversion.converted_non_members':['Converted to other services','Convertidos a otros servicios'],
 'conversion.classification_pending':['Conversion classification pending','Clasificación de conversión pendiente'],
 'conversion.rate':['Conversion %','Conversión %'], 'conversion.member_rate':['Membership conversion %','Conversión a membresía %'],
 'conversion.non_member_rate':['Other service conversion %','Conversión a otros servicios %'], 'conversion.pending_windows':['Open conversion windows','Ventanas de conversión abiertas'],
 'attendance.group_attended':['Group classes attended','Asistencias grupales'],
 'attendance.group_no_shows':['Group · No-show','Grupales · No-show'], 'attendance.group_late_cancels':['Group · Late cancellations','Grupales · Cancelaciones tardías'],
 'attendance.private_no_shows':['Private · No-show','Privadas · No-show'], 'attendance.private_late_cancels':['Private · Late cancellations','Privadas · Cancelaciones tardías'],
 'attendance.massage_no_shows':['Massage · No-show','Masajes · No-show'], 'attendance.massage_late_cancels':['Massage · Late cancellations','Masajes · Cancelaciones tardías'],
 'attendance.attended':['Attended visits','Asistencias efectivas'],
 'attendance.no_shows':['No-shows','No-show'], 'attendance.late_cancels':['Late cancellations','Cancelaciones tardías'],
 'attendance.private_attended':['Private sessions attended','Sesiones privadas asistidas'], 'attendance.massage_attended':['Massages attended','Masajes asistidos'],
 'purchases.group_package':['Group package purchases','Compras de paquetes grupales'], 'purchases.group_single':['Single group class purchases','Compras de clases grupales sueltas'],
 'purchases.private':['Private purchases','Compras de sesiones privadas'], 'purchases.massage':['Massage purchases','Compras de masajes'],
 'purchases.total':['Non-membership, non-trial purchases','Compras sin membresía ni prueba'],
 'purchases.pending_classification':['Purchases pending classification','Compras pendientes de clasificación'], 'purchases.zero_quantity_review':['Zero quantity to review','Cantidad cero por revisar'],
 'sales_units.membership':['Membership sales · units','Ventas de membresías · unidades'],
 'sales_units.group_package':['Group package sales · units','Ventas de paquetes grupales · unidades'],
 'sales_units.group_single':['Single group class sales · units','Ventas de clases grupales sueltas · unidades'],
 'sales_units.private':['Private sales · units','Ventas privadas · unidades'], 'sales_units.massage':['Massage sales · units','Ventas de masajes · unidades'],
 'sales_units.trial':['Trial sales · units','Ventas de pruebas · unidades'], 'sales_units.total':['Service sales · units','Ventas de servicios · unidades'],
 'sales.membership':['Membership sales','Ventas de membresías'], 'sales.group_package':['Group package sales','Ventas de paquetes grupales'],
 'sales.group_single':['Single group class sales','Ventas de clases grupales sueltas'], 'sales.private':['Private sales','Ventas de sesiones privadas'],
 'sales.massage':['Massage sales','Ventas de masajes'], 'sales.trial':['Trial sales','Ventas de pruebas'],
 'sales.total':['Total known sales','Ventas totales conocidas'], 'sales.non_membership_total':['Non-membership sales','Ventas sin membresía'],
 'sales.pending_sale_date_value':['Unclassified sale-date value','Valor por clasificar según fecha de venta'],
};
export const sections = {
 members: ['Members & trials','Socios y pruebas'], retention:['Retention & conversion','Retención y conversión'],
 attendance:['Attendance','Asistencia'], sales:['Purchases & sales','Compras y ventas'],
};
export const sectionFields = {
 members:['retention.current_members','retention.retained','retention.new','retention.reactivated','conversion.trial_classes_attended','conversion.unique_trial_clients'],
 retention:Object.keys(metrics).filter(k=>k.startsWith('retention.')||k.startsWith('conversion.')),
 attendance:Object.keys(metrics).filter(k=>k.startsWith('attendance.')),
 sales:Object.keys(metrics).filter(k=>k.startsWith('sales_units.')||k.startsWith('sales.')),
};
export const charts = {
 members:[{id:'members',title:['Monthly members','Socios del mes'],fields:['retention.retained','retention.new','retention.reactivated']},
 {id:'trials',title:['Trial classes attended','Clases de prueba asistidas'],fields:['conversion.trial_classes_attended']}],
 retention:[{id:'renewals',title:['Not-renewed members','Socios no renovados'],fields:['retention.inactive','retention.attending_paid','retention.attending_unpaid','retention.activity_pending']},
 {id:'rates',title:['Retention & conversion rates','Tasas de retención y conversión'],fields:['retention.rate'],rate:true}],
 attendance:[{id:'group-attended',title:['Group classes attended','Asistencias grupales'],fields:['attendance.group_attended']},
 {id:'group-missed',title:['Missed group bookings','Reservas grupales no asistidas'],fields:['attendance.group_no_shows','attendance.group_late_cancels']}],
 privateAttendance:[{id:'private-attended',title:['Private sessions & massages attended','Sesiones privadas y masajes asistidos'],fields:['attendance.private_attended','attendance.massage_attended']},
 {id:'private-missed',title:['Missed private / massage bookings','Reservas privadas / masajes no asistidas'],fields:['attendance.private_no_shows','attendance.private_late_cancels','attendance.massage_no_shows','attendance.massage_late_cancels']}],
 sales:[{id:'service-units',title:['Services Sales — Units','Ventas de servicios — Unidades'],fields:['sales_units.membership','sales_units.group_package','sales_units.group_single','sales_units.private','sales_units.massage','sales_units.trial'],shared:true},
 {id:'sales',title:['Services Sales — Amount','Ventas de servicios — Importe'],fields:['sales.membership','sales.group_package','sales.group_single','sales.private','sales.massage','sales.trial'],money:true,shared:true}],
};
export const colors = ['#24678c','#66a99b','#e2ad52','#a97baf','#c97066','#8595ad'];
export const valueAt = (row,key) => {const [a,b]=key.split('.');const value=row?.[a]?.[b];return value == null ? null : Number(value);};
export const visibleTotal = (row,fields) => {const values=fields.map(k=>valueAt(row,k));return values.some(v=>v==null)?null:values.reduce((a,b)=>a+b,0);};
export function toggleSeries(selected, key) {return selected.includes(key) ? selected.length>1?selected.filter(k=>k!==key):selected : [...selected,key];}
export function permittedSections(capabilities) {
 return {retention:!!capabilities.can_view_retention_dashboard,conversion:!!capabilities.can_view_conversion_dashboard,
 attendance:!!capabilities.can_view_attendance_dashboard,sales_units:!!capabilities.can_view_monthly_dashboard,purchases:!!capabilities.can_view_monthly_dashboard,
 sales:!!capabilities.can_view_money&&!!capabilities.can_view_revenue_dashboard};
}

export const serviceKeys=['membership','group_package','group_single','private','massage','trial'];
export const serviceLabels={membership:['Memberships','Membresías'],group_package:['Group packages','Paquetes grupales'],group_single:['Single group classes','Clases grupales sueltas'],private:['Private services','Servicios privados'],massage:['Massages','Masajes'],trial:['Trials','Pruebas']};
export function chartLabel(value,{money=false,months=6,rate=false}={}) {
 if(value==null)return '';
 if(rate)return new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(value)+'%';
 if(money&&months===12&&Math.abs(value)>=1000){
  const divisor=Math.abs(value)>=1000000?1000000:1000;
  return new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(value/divisor)+(divisor===1000000?'M':'K');
 }
 return new Intl.NumberFormat('en-US',{maximumFractionDigits:money?0:2}).format(value);
}

export function totalLabelSeries(row,fields){return fields.filter(k=>valueAt(row,k)>0).at(-1)||fields.find(k=>valueAt(row,k)<0)||fields[0];}
