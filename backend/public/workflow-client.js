(() => {
  'use strict';

  const modal = document.getElementById('portalModal');
  const body = () => document.getElementById('portalBody');
  let backendAvailable = false;
  const apiBase = ''; // Same-origin deployment: reliable first-party session cookies.
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const activeLanguage = () => document.querySelector('.langs button.active')?.dataset.lang || 'mn';
  const copy = {
    mn: {
      search:'Хайх', searchPlaceholder:'Нэр, имэйл, салбар…',
      title:'Хөрөнгө оруулалтын платформ', subtitle:'Хөрөнгө оруулагчийн хүсэлт эсвэл төсөл, санхүүжилтийн хүсэлтээ илгээнэ үү. Таны мэдээллийг зөвхөн админ хянаж, нийтэд харуулахгүй.', investor:'Хөрөнгө оруулагчийн хүсэлт', company:'Компани / төслийн хүсэлт', admin:'Админаар нэвтрэх', back:'Буцах', close:'Хаах', send:'Хүсэлт илгээх', sending:'Илгээж байна…', saved:'Хүсэлт амжилттай илгээгдлээ. Админ хянаж холбогдоно.', consent:'Миний мэдээллийг хүсэлтийг хянах болон надтай холбогдох зорилгоор ашиглахыг зөвшөөрч байна.', adminOnly:'Админы хэсэг. Зөвхөн эрх бүхий админ нэвтэрнэ.', email:'И-мэйл', password:'Нууц үг', login:'Нэвтрэх', logout:'Гарах', error:'Хүсэлт амжилтгүй боллоо. Мэдээллээ шалгаад дахин оролдоно уу.', dashboard:'Админы хяналтын самбар', investors:'Хөрөнгө оруулагчийн хүсэлтүүд', companies:'Компани / төслийн хүсэлтүүд', matches:'Гараар тааруулах', matchHistory:'Тааруулалтын түүх', noInvestor:'Одоогоор хөрөнгө оруулагчийн хүсэлт алга.', noCompany:'Одоогоор компани / төслийн хүсэлт алга.', noMatch:'Одоогоор тааруулалт алга.', save:'Өөрчлөлт хадгалах', investorChoice:'Хөрөнгө оруулагч сонгоно уу', companyChoice:'Компани / төсөл сонгоно уу', matchReason:'Тааруулалтын шалтгаан, дотоод тэмдэглэл', createMatch:'Тааруулалт үүсгэх', updateMatch:'Тааруулалт шинэчлэх', matched:'Тааруулалт амжилттай үүслээ.', status:'Төлөв', adminNotes:'Зөвхөн админд харагдах тэмдэглэл', detail:'Дэлгэрэнгүй', created:'Илгээсэн', name:'Овог, нэр', phone:'Утас', amount:'Хөрөнгө оруулах дүн', sector:'Сонирхсон салбар', experience:'Хөрөнгө оруулалтын туршлага', terms:'Хамтын ажиллагааны сонирхол / нөхцөл', notes:'Нэмэлт тайлбар', organization:'Байгууллага эсвэл төслийн нэр', contact:'Холбоо барих хүний нэр', requestedAmount:'Шаардлагатай хөрөнгө оруулалтын дүн', description:'Төслийн товч танилцуулга', purpose:'Хөрөнгө оруулалтын зориулалт', returnTerms:'Хөрөнгө оруулагчид санал болгох өгөөж / нөхцөл', cooperation:'Хамтын ажиллагааны төрөл', new:'Шинэ', under_review:'Хянаж байгаа', approved:'Зөвшөөрсөн', rejected:'Татгалзсан', matchedStatus:'Тааруулсан', proposed:'Санал болгосон', contacted:'Холбогдсон', in_discussion:'Хэлэлцэж байгаа', closed:'Хаасан', select:'Сонгоно уу', emailLabel:'И-мэйл', publicOnly:'Нийтэд харагдахгүй; админ хянана.', invalid:'Бүх шаардлагатай талбарыг зөв бөглөнө үү.', visitor:'Нийтэд нээлттэй хүсэлт илгээх', sectorOptions:['Газар ба үл хөдлөх хөрөнгө','Барилга, бүтээн байгуулалт','Үйлдвэрлэл','Хөдөө аж ахуй','Ложистик, дэд бүтэц','Аялал жуулчлал','Үйлчилгээ, технологи','Уул уурхай','Бусад'], cooperationOptions:['Хувь нийлүүлсэн хөрөнгө','Хамтарсан компани','Зээл / төслийн санхүүжилт','Стратегийн түншлэл','Хэлэлцэнэ']
    },
    en: {
      search:'Search', searchPlaceholder:'Name, email, sector…',
      title:'Investment Platform', subtitle:'Submit an investor application or a company/project funding request. Only the administrator can review your information; it is not public.', investor:'Investor application', company:'Company / project application', admin:'Admin sign in', back:'Back', close:'Close', send:'Submit application', sending:'Submitting…', saved:'Your application was submitted. The administrator will review it and contact you.', consent:'I agree that my information may be used to review this application and contact me.', adminOnly:'Administrator area. Authorized administrators only.', email:'Email', password:'Password', login:'Sign in', logout:'Sign out', error:'Submission failed. Check the information and try again.', dashboard:'Admin review dashboard', investors:'Investor applications', companies:'Company / project applications', matches:'Manual matching', matchHistory:'Match history', noInvestor:'No investor applications yet.', noCompany:'No company/project applications yet.', noMatch:'No matches yet.', save:'Save changes', investorChoice:'Select an investor', companyChoice:'Select a company/project', matchReason:'Match reason / private note', createMatch:'Create match', updateMatch:'Update match', matched:'Match created successfully.', status:'Status', adminNotes:'Admin-only notes', detail:'Details', created:'Submitted', name:'Full name', phone:'Phone', amount:'Investment amount', sector:'Interested sector', experience:'Investment experience', terms:'Cooperation interest / terms', notes:'Additional notes', organization:'Organization or project name', contact:'Contact person name', requestedAmount:'Requested investment amount', description:'Short project description', purpose:'Investment purpose', returnTerms:'Proposed investor return / terms', cooperation:'Preferred cooperation type', new:'New', under_review:'Under review', approved:'Approved', rejected:'Rejected', matchedStatus:'Matched', proposed:'Proposed', contacted:'Contacted', in_discussion:'In discussion', closed:'Closed', select:'Select an option', emailLabel:'Email', publicOnly:'Not public; reviewed by the administrator.', invalid:'Complete all required fields correctly.', visitor:'Public application form', sectorOptions:['Land and real estate','Construction and development','Manufacturing','Agriculture','Logistics and infrastructure','Tourism','Services and technology','Mining','Other'], cooperationOptions:['Equity investment','Joint venture','Loan / project finance','Strategic partnership','Open to discussion']
    },
    zh: {
      search:'搜索', searchPlaceholder:'姓名、邮箱、行业…',
      title:'投资平台', subtitle:'提交投资者申请或企业/项目融资申请。您的信息仅供管理员审核，不会公开。', investor:'投资者申请', company:'企业/项目申请', admin:'管理员登录', back:'返回', close:'关闭', send:'提交申请', sending:'正在提交…', saved:'申请已提交，管理员审核后会与您联系。', consent:'我同意将所填信息用于审核申请并与我联系。', adminOnly:'管理员专区，仅限授权管理员登录。', email:'电子邮箱', password:'密码', login:'登录', logout:'退出', error:'提交失败，请检查信息后重试。', dashboard:'管理员审核面板', investors:'投资者申请', companies:'企业/项目申请', matches:'人工匹配', matchHistory:'匹配记录', noInvestor:'暂无投资者申请。', noCompany:'暂无企业/项目申请。', noMatch:'暂无匹配记录。', save:'保存更改', investorChoice:'选择投资者', companyChoice:'选择企业/项目', matchReason:'匹配原因/内部备注', createMatch:'创建匹配', updateMatch:'更新匹配', matched:'匹配已创建。', status:'状态', adminNotes:'仅管理员可见的备注', detail:'详细信息', created:'提交时间', name:'姓名', phone:'电话', amount:'投资金额', sector:'感兴趣的行业', experience:'投资经验', terms:'合作意向/条件', notes:'补充说明', organization:'机构或项目名称', contact:'联系人姓名', requestedAmount:'所需投资金额', description:'项目简介', purpose:'投资用途', returnTerms:'拟提供的回报/条件', cooperation:'合作类型', new:'新建', under_review:'审核中', approved:'已批准', rejected:'已拒绝', matchedStatus:'已匹配', proposed:'已提出', contacted:'已联系', in_discussion:'洽谈中', closed:'已结束', select:'请选择', emailLabel:'电子邮箱', publicOnly:'不会公开；由管理员审核。', invalid:'请正确填写所有必填项。', visitor:'公开申请表', sectorOptions:['土地与房地产','建筑与开发','制造业','农业','物流与基础设施','旅游业','服务与科技','采矿','其他'], cooperationOptions:['股权投资','合资企业','贷款/项目融资','战略合作','另行协商']
    },
    ja: {
      search:'検索', searchPlaceholder:'氏名、メール、分野…',
      title:'投資プラットフォーム', subtitle:'投資家申請または企業・プロジェクトの資金調達申請を送信してください。情報は管理者のみが確認し、公開されません。', investor:'投資家申請', company:'企業・プロジェクト申請', admin:'管理者ログイン', back:'戻る', close:'閉じる', send:'申請を送信', sending:'送信中…', saved:'申請を受け付けました。管理者が確認後、ご連絡します。', consent:'申請の審査と連絡のために情報を使用することに同意します。', adminOnly:'管理者専用エリアです。許可された管理者のみログインできます。', email:'メールアドレス', password:'パスワード', login:'ログイン', logout:'ログアウト', error:'送信に失敗しました。入力内容を確認して再試行してください。', dashboard:'管理者審査ダッシュボード', investors:'投資家申請', companies:'企業・プロジェクト申請', matches:'手動マッチング', matchHistory:'マッチング履歴', noInvestor:'投資家申請はまだありません。', noCompany:'企業・プロジェクト申請はまだありません。', noMatch:'マッチングはまだありません。', save:'変更を保存', investorChoice:'投資家を選択', companyChoice:'企業・プロジェクトを選択', matchReason:'マッチング理由・内部メモ', createMatch:'マッチを作成', updateMatch:'マッチを更新', matched:'マッチを作成しました。', status:'ステータス', adminNotes:'管理者のみのメモ', detail:'詳細', created:'送信日時', name:'氏名', phone:'電話番号', amount:'投資金額', sector:'関心分野', experience:'投資経験', terms:'協業への関心・条件', notes:'追加メモ', organization:'組織またはプロジェクト名', contact:'担当者名', requestedAmount:'希望調達額', description:'プロジェクト概要', purpose:'投資目的', returnTerms:'投資家への想定リターン・条件', cooperation:'希望する協業形態', new:'新規', under_review:'審査中', approved:'承認', rejected:'却下', matchedStatus:'マッチ済み', proposed:'提案済み', contacted:'連絡済み', in_discussion:'協議中', closed:'終了', select:'選択してください', emailLabel:'メールアドレス', publicOnly:'非公開で管理者が審査します。', invalid:'必須項目を正しく入力してください。', visitor:'公開申請フォーム', sectorOptions:['土地・不動産','建設・開発','製造','農業','物流・インフラ','観光','サービス・テクノロジー','鉱業','その他'], cooperationOptions:['出資','合弁会社','融資・プロジェクトファイナンス','戦略的提携','相談']
    },
    ko: {
      search:'검색', searchPlaceholder:'이름, 이메일, 분야…',
      title:'투자 플랫폼', subtitle:'투자자 신청 또는 기업·프로젝트 자금 요청을 제출하세요. 정보는 관리자만 검토하며 공개되지 않습니다.', investor:'투자자 신청', company:'기업·프로젝트 신청', admin:'관리자 로그인', back:'뒤로', close:'닫기', send:'신청 제출', sending:'제출 중…', saved:'신청이 제출되었습니다. 관리자가 검토 후 연락드립니다.', consent:'신청 검토 및 연락을 위해 정보를 사용하는 데 동의합니다.', adminOnly:'관리자 전용 영역입니다. 권한이 있는 관리자만 로그인할 수 있습니다.', email:'이메일', password:'비밀번호', login:'로그인', logout:'로그아웃', error:'제출에 실패했습니다. 정보를 확인하고 다시 시도하세요.', dashboard:'관리자 검토 대시보드', investors:'투자자 신청', companies:'기업·프로젝트 신청', matches:'수동 매칭', matchHistory:'매칭 기록', noInvestor:'투자자 신청이 아직 없습니다.', noCompany:'기업·프로젝트 신청이 아직 없습니다.', noMatch:'매칭 기록이 아직 없습니다.', save:'변경 사항 저장', investorChoice:'투자자 선택', companyChoice:'기업·프로젝트 선택', matchReason:'매칭 사유 / 내부 메모', createMatch:'매칭 생성', updateMatch:'매칭 업데이트', matched:'매칭이 생성되었습니다.', status:'상태', adminNotes:'관리자 전용 메모', detail:'상세 정보', created:'제출 시각', name:'성명', phone:'전화번호', amount:'투자 금액', sector:'관심 분야', experience:'투자 경험', terms:'협력 관심/조건', notes:'추가 메모', organization:'조직 또는 프로젝트 이름', contact:'담당자 이름', requestedAmount:'요청 투자 금액', description:'프로젝트 요약', purpose:'투자 목적', returnTerms:'투자자 제안 수익/조건', cooperation:'희망 협력 유형', new:'신규', under_review:'검토 중', approved:'승인', rejected:'거절', matchedStatus:'매칭됨', proposed:'제안됨', contacted:'연락됨', in_discussion:'논의 중', closed:'종료', select:'선택하세요', emailLabel:'이메일', publicOnly:'공개되지 않으며 관리자만 검토합니다.', invalid:'필수 항목을 올바르게 입력하세요.', visitor:'공개 신청 양식', sectorOptions:['토지 및 부동산','건설 및 개발','제조업','농업','물류 및 인프라','관광','서비스 및 기술','광업','기타'], cooperationOptions:['지분 투자','합작 회사','대출/프로젝트 금융','전략적 제휴','협의']
    }
  };

  const tr = () => copy[activeLanguage()] || copy.mn;
  const statuses = () => [['new',tr().new],['under_review',tr().under_review],['approved',tr().approved],['rejected',tr().rejected],['matched',tr().matchedStatus]];
  async function wfApi(url, options={}) {
    const response = await fetch(apiBase + url, Object.assign({credentials:'include',headers:{'content-type':'application/json'}}, options));
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.error || tr().error);
    return data;
  }
  function setNotice(message, ok=false) {
    const el=body()?.querySelector('[data-wf-notice]');
    if (el) { el.textContent=message; el.className=ok?'portal-help wf-success':'portal-help wf-error'; el.hidden=!message; }
  }
  function shell(content) {
    body().innerHTML=`<div class="wf-shell"><div class="portal-tabs"><button type="button" class="portal-tab" data-wf-home>${tr().back}</button></div>${content}</div>`;
    body().querySelector('[data-wf-home]')?.addEventListener('click',wfRender);
  }
  function previewBanner() {
    if (location.protocol !== 'file:' && backendAvailable) return '';
    const messages=location.protocol === 'file:'
      ? {mn:'Тойм хувилбар: энэ файлыг дангаар нь нээхэд хүсэлт админд илгээгдэхгүй.',en:'Review preview: this local file cannot send applications to the administrator.',zh:'预览版：单独打开此本地文件不会将申请发送给管理员。',ja:'確認用プレビュー：このローカルファイルから申請は管理者に送信されません。',ko:'검토용 미리보기: 이 로컬 파일에서는 신청서가 관리자에게 전송되지 않습니다.'}
      : {mn:'Хүсэлтийн сервер хараахан холбогдоогүй байна. Одоогоор илгээсэн хүсэлт админд очихгүй.',en:'The application server is not connected yet. Submissions will not reach the administrator.',zh:'申请服务器尚未连接。现在提交的信息不会发送给管理员。',ja:'申請サーバーはまだ接続されていません。送信内容は管理者に届きません。',ko:'신청 서버가 아직 연결되지 않았습니다. 제출 내용은 관리자에게 전달되지 않습니다.'};
    return `<div class="portal-alert">${messages[activeLanguage()]||messages.mn}</div>`;
  }
  function wfRenderHome() {
    shell(`${previewBanner()}<div class="portal-alert"><h2>${tr().title}</h2><p>${tr().subtitle}</p></div><div class="wf-actions"><button class="portal-btn" data-wf-view="investor">${tr().investor}</button><button class="portal-btn" data-wf-view="company">${tr().company}</button><button class="portal-btn dark" data-wf-view="admin">${tr().admin}</button></div><p class="portal-help">${tr().publicOnly}</p><p data-wf-notice role="status" hidden></p>`);
    body().querySelectorAll('[data-wf-view]').forEach(button=>button.addEventListener('click',()=>{
      if(button.dataset.wfView==='investor') wfRenderInvestorForm();
      else if(button.dataset.wfView==='company') wfRenderCompanyForm();
      else wfRenderAdminLogin();
    }));
  }
  function field(label, name, type='text', required=true, placeholder='') {
    const t=tr();
    return `<div class="portal-field"><label for="wf-${name}">${t[label]||label}${required?' *':''}</label><input id="wf-${name}" name="${name}" type="${type}" ${required?'required':''} maxlength="${name==='notes'||name==='shortDescription'||name==='investmentExperience'||name==='cooperationTerms'||name==='investmentPurpose'||name==='proposedReturnTerms'?3000:200}" ${placeholder?`placeholder="${escapeHtml(placeholder)}"`:''}></div>`;
  }
  function area(label,name,required=true) {
    const t=tr();
    return `<div class="portal-field full"><label for="wf-${name}">${t[label]}${required?' *':''}</label><textarea id="wf-${name}" name="${name}" ${required?'required':''} maxlength="5000"></textarea></div>`;
  }
  function sectorSelect(name, label, required=true) {
    const t=tr(), values=['land','construction','manufacturing','agriculture','logistics','tourism','services','mining','other'];
    return `<div class="portal-field"><label for="wf-${name}">${t[label]} *</label><select id="wf-${name}" name="${name}" required><option value="">${t.select}</option>${values.map((v,i)=>`<option value="${v}">${t.sectorOptions[i]}</option>`).join('')}</select></div>`;
  }
  function cooperationSelect(name, label) {
    const t=tr(), values=['equity','joint_venture','project_finance','strategic_partnership','discuss'];
    return `<div class="portal-field"><label for="wf-${name}">${t[label]} *</label><select id="wf-${name}" name="${name}" required><option value="">${t.select}</option>${values.map((v,i)=>`<option value="${v}">${t.cooperationOptions[i]}</option>`).join('')}</select></div>`;
  }
  function consent() { return `<label class="wf-consent"><input type="checkbox" name="privacyConsent" required> ${tr().consent}</label>`; }
  function honeypot() { return `<div class="wf-honeypot" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>`; }
  function attachPublicForm(formId, endpoint) {
    const form=body().querySelector('#'+formId);
    form?.addEventListener('submit',async event=>{
      event.preventDefault();
      const button=form.querySelector('[type="submit"]');
      if (location.protocol === 'file:') { setNotice(previewBanner().replace(/<[^>]*>/g,'').trim()); return; }
      button.disabled=true; button.textContent=tr().sending; setNotice('');
      const payload=Object.fromEntries(new FormData(form).entries()); payload.privacyConsent=payload.privacyConsent==='on';
      try { await wfApi(endpoint,{method:'POST',body:JSON.stringify(payload)}); shell(`<div class="portal-alert wf-success" role="status"><h2>${tr().saved}</h2></div><div class="wf-actions"><button class="portal-btn" data-wf-home>${tr().back}</button><button class="portal-btn ghost" data-wf-close>${tr().close}</button></div>`); body().querySelector('[data-wf-home]')?.addEventListener('click',wfRender); body().querySelector('[data-wf-close]')?.addEventListener('click',window.closePortal); }
      catch(error){ setNotice(error.message||tr().error); button.disabled=false; button.textContent=tr().send; }
    });
  }
  function wfRenderInvestorForm() {
    const t=tr();
    shell(`${previewBanner()}<h2>${t.investor}</h2><p class="portal-help">${t.publicOnly}</p><form id="wf-investor-form" class="portal-form">${field('name','fullName')}${field('emailLabel','email','email')}${field('phone','phone','tel')}${field('amount','investmentAmount')}${sectorSelect('interestedSector','sector')}${area('experience','investmentExperience')}${area('terms','cooperationTerms')}${area('notes','notes',false)}${honeypot()}<div class="portal-field full">${consent()}</div><div class="portal-field full"><p data-wf-notice role="status" hidden></p><button class="portal-btn" type="submit">${t.send}</button></div></form>`);
    attachPublicForm('wf-investor-form','/api/applications/investor');
  }
  function wfRenderCompanyForm() {
    const t=tr();
    shell(`${previewBanner()}<h2>${t.company}</h2><p class="portal-help">${t.publicOnly}</p><form id="wf-company-form" class="portal-form">${field('organization','organizationOrProjectName')}${field('contact','contactPersonName')}${field('emailLabel','email','email')}${field('phone','phone','tel')}${field('requestedAmount','requestedAmount')}${sectorSelect('sector','sector')}${area('description','shortDescription')}${area('purpose','investmentPurpose')}${area('returnTerms','proposedReturnTerms')}${cooperationSelect('cooperationType','cooperation')}${honeypot()}<div class="portal-field full">${consent()}</div><div class="portal-field full"><p data-wf-notice role="status" hidden></p><button class="portal-btn" type="submit">${t.send}</button></div></form>`);
    attachPublicForm('wf-company-form','/api/applications/company-project');
  }
  function wfRenderAdminLogin() {
    const t=tr();
    shell(`<h2>${t.admin}</h2><div class="portal-alert">${t.adminOnly}</div><form id="wf-admin-login" class="portal-form">${field('email','email','email')}${field('password','password','password')}<div class="portal-field full"><p data-wf-notice role="status" hidden></p><button class="portal-btn dark" type="submit">${t.login}</button></div></form>`);
    body().querySelector('#wf-admin-login')?.addEventListener('submit',async event=>{
      event.preventDefault(); const form=event.currentTarget,fd=new FormData(form),button=form.querySelector('[type="submit"]');
      button.disabled=true; setNotice('');
      try { await wfApi('/api/login',{method:'POST',body:JSON.stringify({email:fd.get('email'),password:fd.get('password'),adminOnly:true})}); await wfRender(); }
      catch(error){ setNotice(error.message||tr().error); button.disabled=false; }
    });
  }
  function applicationCard(app,type) {
    const t=tr(), investor=type==='investor';
    const title=investor?app.full_name:app.organization_or_project_name;
    const when=app.created_at?new Date(app.created_at).toLocaleString():'';
    const info=investor
      ? [[t.name,app.full_name],[t.emailLabel,app.email],[t.phone,app.phone],[t.amount,app.investment_amount],[t.sector,app.interested_sector],[t.experience,app.investment_experience],[t.terms,app.cooperation_terms],[t.notes,app.notes],[t.created,when]]
      : [[t.organization,app.organization_or_project_name],[t.contact,app.contact_person_name],[t.emailLabel,app.email],[t.phone,app.phone],[t.requestedAmount,app.requested_amount],[t.sector,app.sector],[t.description,app.short_description],[t.purpose,app.investment_purpose],[t.returnTerms,app.proposed_return_terms],[t.cooperation,app.cooperation_type],[t.created,when]];
    const searchable=[title,...info.map(([,value])=>value||''),app.status,app.admin_notes||''].join(' ').toLowerCase();
    return `<article class="wf-application" data-app-status="${escapeHtml(app.status)}" data-app-search="${escapeHtml(searchable)}"><div class="wf-application-head"><strong>${escapeHtml(title)}</strong><span class="portal-status ${app.status==='approved'?'approved':app.status==='rejected'?'rejected':''}">${escapeHtml(app.status==='matched'?t.matchedStatus:(t[app.status]||app.status))}</span></div><details><summary>${t.detail}</summary><div class="wf-data-grid">${info.map(([label,value])=>`<div><b>${escapeHtml(label)}</b><p>${escapeHtml(value||'—')}</p></div>`).join('')}</div></details><form class="wf-review-form" data-type="${type}" data-id="${escapeHtml(app.id)}"><label>${t.status}<select name="status">${statuses().map(([value,label])=>`<option value="${value}" ${app.status===value?'selected':''}>${label}</option>`).join('')}</select></label><label class="wf-note-label">${t.adminNotes}<textarea name="adminNotes" maxlength="5000">${escapeHtml(app.admin_notes||'')}</textarea></label><button class="portal-btn" type="submit">${t.save}</button><p data-wf-notice role="status" hidden></p></form></article>`;
  }
  function matchCard(match) {
    const t=tr();
    const statusOptions=[['proposed',t.proposed],['contacted',t.contacted],['in_discussion',t.in_discussion],['closed',t.closed]];
    return `<article class="wf-application"><div class="wf-application-head"><strong>${escapeHtml(match.investor_name)} ↔ ${escapeHtml(match.organization_or_project_name)}</strong><span class="portal-status">${escapeHtml(t[match.match_status]||match.match_status)}</span></div><p>${escapeHtml(match.investor_email)} · ${escapeHtml(match.company_email)}</p><form class="wf-match-update" data-id="${escapeHtml(match.id)}"><label>${t.status}<select name="matchStatus">${statusOptions.map(([value,label])=>`<option value="${value}" ${match.match_status===value?'selected':''}>${label}</option>`).join('')}</select></label><label class="wf-note-label">${t.matchReason}<textarea name="adminNote" maxlength="3000">${escapeHtml(match.admin_note||'')}</textarea></label><button class="portal-btn" type="submit">${t.updateMatch}</button></form></article>`;
  }
  function renderAdminDashboard(data) {
    const t=tr(), investors=data.investorApplications||[], companies=data.companyApplications||[], matches=data.matches||[];
    const eligibleInvestors=investors.filter(x=>['approved','matched'].includes(x.status));
    const eligibleCompanies=companies.filter(x=>['approved','matched'].includes(x.status));
    const option=(item,label)=>`<option value="${escapeHtml(item.id)}">${escapeHtml(label)}</option>`;
    body().innerHTML=`<div class="wf-shell"><div class="wf-admin-header"><div><p class="kicker">IKH MONGOL / ADMIN</p><h2>${t.dashboard}</h2></div><button class="portal-btn dark" data-wf-logout>${t.logout}</button></div><div class="portal-grid wf-stats"><div class="portal-card"><div class="num">${investors.length}</div><h3>${t.investors}</h3></div><div class="portal-card"><div class="num">${companies.length}</div><h3>${t.companies}</h3></div><div class="portal-card"><div class="num">${matches.length}</div><h3>${t.matchHistory}</h3></div></div><div class="wf-admin-tools"><label>${t.search||'Search'}<input type="search" data-wf-search placeholder="${t.searchPlaceholder||'Name, email, sector...'}"></label><label>${t.status}<select data-wf-status-filter><option value="">${t.select}</option><option value="new">${t.new}</option><option value="under_review">${t.under_review}</option><option value="approved">${t.approved}</option><option value="rejected">${t.rejected}</option><option value="matched">${t.matchedStatus}</option></select></label></div><section class="wf-section"><h3>${t.investors}</h3>${investors.length?investors.map(x=>applicationCard(x,'investor')).join(''):`<div class="portal-empty">${t.noInvestor}</div>`}</section><section class="wf-section"><h3>${t.companies}</h3>${companies.length?companies.map(x=>applicationCard(x,'company-project')).join(''):`<div class="portal-empty">${t.noCompany}</div>`}</section><section class="wf-section"><h3>${t.matches}</h3>${eligibleInvestors.length&&eligibleCompanies.length?`<form id="wf-match-create" class="portal-form"><div class="portal-field"><label>${t.investorChoice}</label><select name="investorId" required><option value="">${t.select}</option>${eligibleInvestors.map(x=>option(x,`${x.full_name} · ${x.investment_amount}`)).join('')}</select></div><div class="portal-field"><label>${t.companyChoice}</label><select name="companyProjectId" required><option value="">${t.select}</option>${eligibleCompanies.map(x=>option(x,`${x.organization_or_project_name} · ${x.requested_amount}`)).join('')}</select></div><div class="portal-field full"><label>${t.matchReason}</label><textarea name="adminNote" maxlength="3000"></textarea></div><div class="portal-field full"><p data-wf-notice role="status" hidden></p><button class="portal-btn" type="submit">${t.createMatch}</button></div></form>`:`<div class="portal-empty">${t.noInvestor} ${t.noCompany}</div>`}<h4 class="wf-subhead">${t.matchHistory}</h4>${matches.length?matches.map(matchCard).join(''):`<div class="portal-empty">${t.noMatch}</div>`}</section></div>`;
    const filterCards=()=>{
      const search=(body().querySelector('[data-wf-search]')?.value||'').trim().toLowerCase();
      const status=body().querySelector('[data-wf-status-filter]')?.value||'';
      body().querySelectorAll('[data-app-status]').forEach(card=>{
        const statusMatch=!status||card.dataset.appStatus===status;
        const searchMatch=!search||(card.dataset.appSearch||'').includes(search);
        card.hidden=!(statusMatch&&searchMatch);
      });
    };
    body().querySelector('[data-wf-search]')?.addEventListener('input',filterCards);
    body().querySelector('[data-wf-status-filter]')?.addEventListener('change',filterCards);
    body().querySelector('[data-wf-logout]')?.addEventListener('click',async()=>{try{await wfApi('/api/logout',{method:'POST',body:'{}'});}finally{wfRenderHome();}});
    body().querySelectorAll('.wf-review-form').forEach(form=>form.addEventListener('submit',async event=>{
      event.preventDefault(); const fd=new FormData(form),button=form.querySelector('[type="submit"]'); button.disabled=true;
      try { await wfApi(`/api/admin/applications/${encodeURIComponent(form.dataset.type)}/${encodeURIComponent(form.dataset.id)}`,{method:'PATCH',body:JSON.stringify({status:fd.get('status'),adminNotes:fd.get('adminNotes')})}); await wfRenderAdmin(); }
      catch(error){const notice=form.querySelector('[data-wf-notice]');notice.textContent=error.message;notice.hidden=false;button.disabled=false;}
    }));
    body().querySelector('#wf-match-create')?.addEventListener('submit',async event=>{
      event.preventDefault(); const form=event.currentTarget,fd=new FormData(form),button=form.querySelector('[type="submit"]');button.disabled=true;
      try { await wfApi('/api/admin/matches',{method:'POST',body:JSON.stringify(Object.fromEntries(fd.entries()))}); await wfRenderAdmin(); }
      catch(error){const notice=form.querySelector('[data-wf-notice]');notice.textContent=error.message;notice.hidden=false;button.disabled=false;}
    });
    body().querySelectorAll('.wf-match-update').forEach(form=>form.addEventListener('submit',async event=>{
      event.preventDefault();const fd=new FormData(form),button=form.querySelector('[type="submit"]');button.disabled=true;
      try { await wfApi(`/api/admin/matches/${encodeURIComponent(form.dataset.id)}`,{method:'PATCH',body:JSON.stringify(Object.fromEntries(fd.entries()))}); await wfRenderAdmin(); }
      catch(error){button.disabled=false;alert(error.message);}
    }));
  }
  async function wfRenderAdmin() {
    body().innerHTML='<div class="portal-empty">…</div>';
    try { const data=await wfApi('/api/admin/dashboard'); renderAdminDashboard(data); }
    catch(error){ if(error.message.includes('Нэвтэр')||error.message.toLowerCase().includes('sign in')) wfRenderAdminLogin(); else { body().innerHTML=`<div class="portal-alert">${escapeHtml(error.message)}</div><button class="portal-btn" data-wf-back>${tr().back}</button>`;body().querySelector('[data-wf-back]')?.addEventListener('click',wfRenderHome); } }
  }
  async function wfRender() {
    modal?.classList.add('open');
    body().innerHTML='<div class="portal-empty">…</div>';
    try { const health=await wfApi('/api/health'); if(health.status!=='ok') throw new Error('API unavailable'); backendAvailable=true; const data=await wfApi('/api/me'); if(data.user?.role==='admin') await wfRenderAdmin(); else wfRenderHome(); }
    catch { backendAvailable=false; wfRenderHome(); }
  }
  const style=document.createElement('style');
  style.textContent='.wf-shell{padding:4px}.wf-actions{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0}.wf-success{color:#17643b!important}.wf-error{color:#a11!important}.wf-consent{display:flex;align-items:flex-start;gap:10px;line-height:1.6}.wf-consent input{margin-top:4px}.wf-honeypot{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}.wf-application{background:#fff;border:1px solid #e0e6ed;border-top:3px solid #c8a45d;padding:18px;margin:12px 0;color:#172638}.wf-application-head,.wf-admin-header{display:flex;justify-content:space-between;align-items:center;gap:12px}.wf-application details{margin:12px 0}.wf-application summary{cursor:pointer;font-weight:700}.wf-data-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}.wf-data-grid p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}.wf-review-form{display:grid;grid-template-columns:1fr 2fr auto;align-items:end;gap:12px;border-top:1px solid #e0e6ed;padding-top:14px}.wf-review-form label,.wf-match-update label{display:grid;gap:6px}.wf-review-form select,.wf-review-form textarea,.wf-match-update select,.wf-match-update textarea{width:100%;padding:10px;border:1px solid #cbd3dc;border-radius:3px;font:inherit}.wf-review-form textarea,.wf-match-update textarea{min-height:72px}.wf-note-label{grid-column:auto}.wf-section{margin:26px 0}.wf-stats{margin:16px 0 24px}.wf-subhead{margin-top:25px}.wf-admin-tools{display:grid;grid-template-columns:minmax(220px,1fr) 210px;gap:12px;padding:14px;border:1px solid #e0e6ed;background:#f8fafb}.wf-admin-tools label{display:grid;gap:6px;font-size:11px;font-weight:700;color:#34465a}.wf-admin-tools input,.wf-admin-tools select{width:100%;padding:11px;border:1px solid #cbd3dc;border-radius:3px;background:#fff;color:#172638;font:13px inherit}.wf-admin-tools input:focus,.wf-admin-tools select:focus{outline:2px solid #c8a45d55;border-color:#c8a45d}@media(max-width:700px){.wf-data-grid,.wf-review-form,.wf-admin-tools{grid-template-columns:1fr}.wf-review-form .wf-note-label{grid-column:1}.wf-admin-header{align-items:flex-start;flex-direction:column}}';
  document.head.appendChild(style);
  window.openPortal = wfRender;
  window.portalRender = wfRender;
  window.openAdmin = async () => {
    modal?.classList.add('open');
    body().innerHTML='<div class="portal-empty">…</div>';
    try {
      const health=await wfApi('/api/health');
      if(health.status!=='ok') throw new Error('API unavailable');
      backendAvailable=true;
      const data=await wfApi('/api/me');
      if(data.user?.role==='admin') await wfRenderAdmin();
      else wfRenderAdminLogin();
    } catch {
      backendAvailable=false;
      wfRenderAdminLogin();
    }
  };
  window.addEventListener('site-language-changed',()=>{if(modal?.classList.contains('open'))wfRender();});
})();
