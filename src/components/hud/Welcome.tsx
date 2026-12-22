import {
  ArrowUpRight,
  Dices,
  Gift,
  MousePointer2,
  Sparkles,
  TreePine,
  Trophy,
} from "lucide-react";
import "./Welcome.css";

export function Welcome({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="welcome">
      <div className="welcome-greeting">
        <div className="welcome-tree" aria-hidden="true">
          <Sparkles size={17} />
          <TreePine size={52} strokeWidth={1.3} />
          <Gift size={22} />
        </div>
        <p className="welcome-eyebrow">MERRY CHRISTMAS · VIỆT NAM</p>
        <p className="welcome-wish">
          Chúc bạn một mùa Noel ấm áp,
          <br />
          đong đầy niềm vui và những lượt gieo may mắn.
        </p>
      </div>
      <div className="welcome-instructions">
        <div className="welcome-tip">
          <Dices size={21} />
          <div>
            <h3>Gieo xúc xắc, khám phá Việt Nam</h3>
            <p>
              Bấm “Tung xúc xắc” khi đến lượt. Nhân vật tự nhảy theo số bước. Đổ
              đôi được thêm lượt, ba lần đôi liên tiếp sẽ đến Đảo Băng Giá.
            </p>
          </div>
        </div>
        <div className="welcome-tip">
          <Gift size={21} />
          <div>
            <h3>Xây cơ nghiệp giữa mùa lễ hội</h3>
            <p>
              Mua đất trống, nâng cấp nhà để tăng tiền thuê. Mở hộp quà, đón cơ
              hội và để dành tiền cho những bất ngờ trên đường đi.
            </p>
          </div>
        </div>
        <div className="welcome-tip">
          <MousePointer2 size={21} />
          <div>
            <h3>Tự do ngắm nhìn bàn cờ</h3>
            <p>
              Kéo để xoay góc nhìn, cuộn để thu phóng. Bấm một ô để xem chi tiết
              và dùng nút đặt lại để về toàn cảnh.
            </p>
          </div>
        </div>
      </div>
      <div className="welcome-victory">
        <Trophy size={21} />
        <div>
          <h3>Ba con đường chiến thắng</h3>
          <p>
            Trở thành người cuối cùng chưa phá sản · Sở hữu đủ 4 khu nghỉ dưỡng
            · Độc quyền 3 cụm màu bất kỳ.
          </p>
        </div>
      </div>
      <button className="welcome-continue" onClick={onContinue} autoFocus>
        Sẵn sàng đón Giáng Sinh <ArrowUpRight size={19} />
      </button>
    </div>
  );
}
