package app

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"
)

// a page answers with the simplified tawjih of its verses, and every reference to a text is to one that is there
func TestPageQiraat(t *testing.T) {
	r := httptest.NewRecorder()
	Handler().ServeHTTP(r, httptest.NewRequest("GET", "/api/qiraat/1", nil))
	var d struct {
		Easy   map[string]string `json:"easy"`
		Tawjih map[string]string `json:"tawjih"`
		V      map[string]struct {
			E  []int   `json:"e"`
			EM [][]int `json:"em"`
		} `json:"v"`
	}
	if err := json.Unmarshal(r.Body.Bytes(), &d); err != nil || r.Code != 200 {
		t.Fatal(r.Code, err)
	}
	if len(d.Tawjih) == 0 || len(d.V["1:4"].E) == 0 || len(d.Easy) == 0 {
		t.Fatalf("1:4 has no tawjih: %+v", d.V["1:4"])
	}
	for k, v := range qiraatData.V {
		var words []json.RawMessage
		if err := json.Unmarshal(v.W, &words); err != nil {
			t.Fatal(k, err)
		}
		if len(v.E) != len(v.EM) {
			t.Errorf("%s: %d texts, %d lists of words", k, len(v.E), len(v.EM))
		}
		for _, i := range v.E {
			if i < 0 || i >= len(qiraatData.Easy) {
				t.Errorf("%s: no text %d", k, i)
			}
		}
		for _, m := range v.EM {
			for _, w := range m {
				if w < 0 || w >= len(words) {
					t.Errorf("%s: no word %d", k, w)
				}
			}
		}
	}
	for i, h := range qiraatData.Easy {
		if strings.Count(h, "<p>") != strings.Count(h, "</p>") || strings.Count(h, "<span") != strings.Count(h, "</span>") {
			t.Errorf("text %d: tags are not closed", i)
		}
	}
}

// a reading joined to the next verse has the recordings of both; two of the 18 places have none that is heard (qiraat-wasl.mjs)
func TestQiraatNextAudio(t *testing.T) {
	r := httptest.NewRecorder()
	Handler().ServeHTTP(r, httptest.NewRequest("GET", "/api/qiraat/1", nil))
	places := 0
	for k, v := range qiraatData.V {
		var words [][]json.RawMessage
		if err := json.Unmarshal(v.W, &words); err != nil {
			t.Fatal(k, err)
		}
		joined := false
		for _, w := range words {
			var faces [][]any
			if err := json.Unmarshal(w[3], &faces); err != nil {
				t.Fatal(k, err)
			}
			for _, f := range faces {
				if len(f) > 4 {
					joined = true
				}
				if k != "1:3" && k != "1:4" {
					continue
				}
				want := map[any]string{"288/001003.mp3": "288/001004.mp3", "277/001003.mp3": "277/001004.mp3"}
				if len(f) == 2 { // السوسي stops between the two, and his idgham is not heard
					continue
				}
				if len(f) != 5 || f[4] != want[f[2]] {
					t.Errorf("%s: %v", k, f)
				}
			}
		}
		if joined {
			places++
		}
	}
	if places != 32 {
		t.Errorf("%d verses have a reading joined to another, not 32", places)
	}
}
