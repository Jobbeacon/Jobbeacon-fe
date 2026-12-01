import { Search } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import heroImage from "../../../assets/home/lighthouse-hero.png";
import { JobKeywordSuggest } from "../../jobs/components/JobKeywordSuggest";
import { LocationPicker } from "../../jobs/components/LocationPicker";
import { addRecentSearch } from "../../jobs/utils/recentSearches";
import styles from "./HeroSearch.module.css";

export default function HeroSearch({ popularSkills }: { popularSkills: string[] }) {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  // Sang trang việc làm với bộ lọc đã chọn, giữ địa điểm đang chọn.
  const goToJobs = (filter: { keyword?: string; skills?: string }) => {
    const params = new URLSearchParams();
    if (filter.keyword) params.set("keyword", filter.keyword);
    if (filter.skills) params.set("skills", filter.skills);
    if (location) params.set("location", location);
    const query = params.toString();
    navigate(query ? `/jobs?${query}` : "/jobs");
  };

  const searchKeyword = (value: string) => {
    addRecentSearch(value);
    goToJobs({ keyword: value.trim() });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    searchKeyword(keyword);
  };

  return (
    <section
      className={styles.hero}
      style={{
        backgroundImage: `linear-gradient(90deg, rgba(235,247,255,.98) 0%, rgba(235,247,255,.88) 43%, rgba(235,247,255,.04) 72%), url(${heroImage})`,
      }}
    >
      <div className={styles.content}>
        <h1>
          Tìm công việc <span>phù hợp với bạn</span>
        </h1>
        <p>Tổng hợp tin tuyển dụng từ nhiều trang tuyển dụng</p>
        <form className={styles.searchBox} role="search" onSubmit={handleSubmit}>
          <JobKeywordSuggest
            variant="hero"
            value={keyword}
            onValueChange={setKeyword}
            onSubmitKeyword={searchKeyword}
            // Bộ lọc kỹ năng phân tách bằng dấu phẩy: tên có dấu phẩy thì tìm như từ khoá.
            onPickSkill={(name) => (name.includes(",") ? searchKeyword(name) : goToJobs({ skills: name }))}
            onPickCompany={(companyId) => navigate(`/companies/${encodeURIComponent(companyId)}`)}
          />
          <LocationPicker value={location} onChange={setLocation} />
          <button type="submit">
            <Search aria-hidden="true" />
            Tìm việc
          </button>
        </form>
        {popularSkills.length > 0 ? (
          <div className={styles.popular}>
            <strong>Kỹ năng phổ biến:</strong>
            {popularSkills.map((skill) => (
              <Link key={skill} to={`/jobs?${new URLSearchParams({ skills: skill })}`}>
                {skill}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
