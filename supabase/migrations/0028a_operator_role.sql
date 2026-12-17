-- 권한에 「운영자」 추가 (1/2)
-- 관리자 > 운영자 > 운영진 > 회원
-- 새 권한 값은 추가한 실행 안에서 바로 쓸 수 없어서, 이 파일을 먼저 실행한 뒤 0028b를 실행한다.

alter type member_role add value if not exists 'operator' before 'admin';
