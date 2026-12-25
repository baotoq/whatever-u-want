package quickadd

import (
	"errors"
	"testing"
	"time"

	"github.com/baotoq/whatever-u-want/internal/auth"
	"github.com/baotoq/whatever-u-want/internal/places"
	"github.com/baotoq/whatever-u-want/internal/quota"
)

func TestAnswer(t *testing.T) {
	em := auth.Partner{ID: 2, DisplayName: "Em"}
	match := func(m places.LinkMatch) Result {
		m.Name = "Lẩu Cô Ba"
		return Result{Matches: []places.LinkMatch{m}}
	}
	tests := []struct {
		name string
		res  Result
		err  error
		want string
	}{
		{"saved", Result{Place: &places.Place{Name: "Lẩu Cô Ba", Area: "Quận 1"}}, nil, "Đã lưu Lẩu Cô Ba, Quận 1."},
		{"saved without an area", Result{Place: &places.Place{Name: "Lẩu Cô Ba"}}, nil, "Đã lưu Lẩu Cô Ba."},
		{"saved under a guessed name", Result{Place: &places.Place{Name: "Lẩu ngon", Area: "Quận 1"}, GuessedName: true}, nil,
			"Đã lưu “Lẩu ngon”. Tên này app đoán, sai thì mở app sửa nha."},
		{"on the list", match(places.LinkMatch{}), nil, "Lẩu Cô Ba có trong danh sách rồi."},
		{"blacklisted", match(places.LinkMatch{Blacklist: &places.MatchBlacklist{By: em, Reason: "hôi"}}), nil,
			"Lẩu Cô Ba có rồi, mà bị Em chê: hôi."},
		{"blacklisted without a reason", match(places.LinkMatch{Blacklist: &places.MatchBlacklist{By: em}}), nil,
			"Lẩu Cô Ba có rồi, mà bị Em chê."},
		{"removed lately", match(places.LinkMatch{RemovedAt: &t0}), nil, "Lẩu Cô Ba vừa bị xoá, mở app lấy lại nha."},
		{"no link", Result{Reason: ptr(ReasonNoLink)}, nil, "Không thấy link TikTok hay Google Maps nào."},
		{"not one place", Result{Reason: ptr(ReasonNotOnePlace)}, nil, "Link này không trỏ tới một quán hay một video."},
		{"unreachable", Result{Reason: ptr(ReasonUnreachable)}, nil, "Không đọc được link này, thử lại sau nha."},
		{"too many", Result{}, quota.ExceededError{RetryAt: time.Date(2026, 12, 25, 7, 5, 0, 0, time.UTC)},
			"Lưu nhiều quá rồi, đợi tới 14:05 nha."},
		{"broken", Result{}, errors.New("boom"), "Chưa lưu được, thử lại sau nha."},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			// Act
			got := Answer(tc.res, tc.err)

			// Assert
			if got != tc.want {
				t.Errorf("Answer = %q, want %q", got, tc.want)
			}
		})
	}
}
