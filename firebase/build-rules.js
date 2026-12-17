// Veritabanı kurallarını üretir: npm run rules  ->  firebase/database.rules.json
import { writeFileSync } from 'node:fs'

export function buildRules(rootName = 'irfaniye_v2') {
  const val = (path) => `root.child('${rootName}/' + ${path}).val()`
  const me = (field) => val(`'users/' + auth.uid + '/${field}'`)
  const mine = (field) => val(`'staff/' + ${me('staffId')} + '/${field}'`)
  const any = (...rules) => rules.join(' || ')

  const admin = `(auth != null && ${me('role')} === 'admin')`
  const staff = `(auth != null && ${me('role')} === 'staff' && ${mine('active')} === true)`
  const staffAll = `(${staff} && ${mine('scope')} === 'all')`
  // $sid: öğrenci kimliği
  const staffSees = `(${staff} && (${mine('scope')} === 'all' || ${val(`'staffStudents/' + ${me('staffId')} + '/' + $sid`)} === true))`
  const parentSees = `(auth != null && ${me('role')} === 'parent' && ${val(`'parents/' + ${me('parentId')} + '/students/' + $sid`)} === true)`
  const member = any(admin, staff, `(auth != null && ${me('role')} === 'parent')`)
  const staffMay = (p) => `(${staff} && ${mine(`permissions/${p}`)} === true)`
  // Öğrenciye ait veriyi, o öğrenciyi gören ve yetkisi olan personel yazar.
  const writes = (p) => ({ '.write': any(admin, `(${staffSees} && ${mine(`permissions/${p}`)} === true)`) })
  const perStudent = (inner, extra = []) => ({ '.read': any(admin, ...extra), '.write': admin, $sid: { '.read': any(staffSees, parentSees), ...inner } })

  return {
    rules: {
      [rootName]: {
        // İlk yönetici yalnızca bir kez, kendi hesabı için oluşturulur.
        kurulum: { '.read': true, '.write': `auth != null && !data.exists() && newData.val() === true && newData.parent().child('users/' + auth.uid + '/role').val() === 'admin'` },
        users: {
          '.read': admin,
          $uid: {
            '.read': 'auth != null && auth.uid === $uid',
            '.write': any(admin, `(auth != null && auth.uid === $uid && !root.child('${rootName}/kurulum').exists() && newData.parent().parent().child('kurulum').val() === true && newData.child('role').val() === 'admin')`),
            role: { '.validate': `newData.val() === 'admin' || newData.val() === 'staff' || newData.val() === 'parent'` },
          },
        },
        // Giriş yapmadan önce okunur; listelenemez, yalnızca özeti bilinen tek kayıt okunur.
        logins: { $key: { '.read': true, '.write': admin } },
        settings: { '.read': member, '.write': admin },
        staffNames: { '.read': member, '.write': admin },
        hadisler: { '.read': any(admin, staff), '.write': admin },
        duties: { '.read': any(admin, staff), '.write': any(admin, staffMay('gorevler')) },
        staff: { '.read': admin, '.write': admin, $id: { '.read': `auth != null && ${me('staffId')} === $id` } },
        parents: { '.read': admin, '.write': admin, $id: { '.read': `auth != null && ${me('role')} === 'parent' && ${me('parentId')} === $id` } },
        staffStudents: { '.read': admin, '.write': admin, $id: { '.read': `auth != null && ${me('staffId')} === $id` } },
        students: perStudent({}, [staffAll]),
        contacts: { '.read': any(admin, staffAll), '.write': admin, $sid: { '.read': staffSees } },
        attendance: perStudent({ $date: { $slot: writes('yoklama') } }),
        taken: { '.read': member, '.write': any(admin, staffMay('yoklama')) },
        records: perStudent({
          courseScores: writes('akademi'), tests: writes('akademi'), exams: writes('akademi'), reviews: writes('akademi'),
          leaveReturns: writes('izin'), waivers: writes('izin'), checkouts: writes('izin'),
          quran: writes('kuran'), bonus: writes('siralama'),
        }, [staffAll]),
        tests: { '.read': member, '.write': any(admin, staffMay('akademi')) },
        exams: { '.read': member, '.write': any(admin, staffMay('akademi')) },
      },
    },
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(new URL('./database.rules.json', import.meta.url), JSON.stringify(buildRules(), null, 2) + '\n')
