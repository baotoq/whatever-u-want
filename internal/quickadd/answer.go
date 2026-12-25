package quickadd

import (
	"errors"
	"fmt"

	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/quota"
)

const Failed = "Chưa lưu được, thử lại sau nha."

func Answer(res Result, err error) string {
	var exceeded quota.ExceededError
	switch {
	case errors.As(err, &exceeded):
		return "Lưu nhiều quá rồi, đợi tới " + exceeded.RetryAt.In(places.Vietnam).Format("15:04") + " nha."
	case err != nil:
		return Failed
	case res.Place != nil && res.GuessedName:
		return fmt.Sprintf("Đã lưu “%s”. Tên này app đoán, sai thì mở app sửa nha.", res.Place.Name)
	case res.Place != nil && res.Place.Area != "":
		return fmt.Sprintf("Đã lưu %s, %s.", res.Place.Name, res.Place.Area)
	case res.Place != nil:
		return fmt.Sprintf("Đã lưu %s.", res.Place.Name)
	case len(res.Matches) > 0:
		return alreadyThere(res.Matches[0])
	case res.Reason == nil:
		return Failed
	}
	switch *res.Reason {
	case ReasonNoLink:
		return "Không thấy link TikTok hay Google Maps nào."
	case ReasonNotOnePlace:
		return "Link này không trỏ tới một quán hay một video."
	default:
		return "Không đọc được link này, thử lại sau nha."
	}
}

func alreadyThere(m places.LinkMatch) string {
	switch {
	case m.RemovedAt != nil:
		return fmt.Sprintf("%s vừa bị xoá, mở app lấy lại nha.", m.Name)
	case m.Blacklist != nil && m.Blacklist.Reason != "":
		return fmt.Sprintf("%s có rồi, mà bị %s chê: %s.", m.Name, m.Blacklist.By.DisplayName, m.Blacklist.Reason)
	case m.Blacklist != nil:
		return fmt.Sprintf("%s có rồi, mà bị %s chê.", m.Name, m.Blacklist.By.DisplayName)
	default:
		return fmt.Sprintf("%s có trong danh sách rồi.", m.Name)
	}
}
